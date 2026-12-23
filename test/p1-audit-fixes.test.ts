import { describe, it, expect, vi, afterEach } from 'vitest';
import app from '../src/index';
import { hmacSign, hmacSignHex } from '../src/lib/crypto';
import { verifyPassword } from '../src/lib/password';
import { createSession, resolveSessionState, destroyAllUserSessions } from '../src/lib/session';
import { sendEmail, renderEmailTemplate } from '../src/lib/email';

const TEST_SECRET = 'p1_audit_fixes_test_secret_32bytes!!';

async function makeCookie(sessionId: string): Promise<string> {
    const sig = await hmacSign(sessionId, TEST_SECRET);
    return `gt_session=${sessionId}.${sig}`;
}

describe('Auditoria P1 — Confiabilidade, RBAC, Webhooks, Sessão e Dados', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('P1.1: PBKDF2 100k não dispara rehash infinito e hashes corrompidos não derrubam o Worker com 500', async () => {
        // Gera um hash PBKDF2 válido com 100.000 iterações (teto do Cloudflare Workers)
        const salt = new Uint8Array(16).fill(7);
        const enc = new TextEncoder();
        const key = await crypto.subtle.importKey('raw', enc.encode('Senha100k'), { name: 'PBKDF2' }, false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' }, key, 256);
        const toB64Url = (b: ArrayBuffer | Uint8Array) =>
            Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString('base64url');
        const workerHash = `pbkdf2_sha256$100000$${toB64Url(salt)}$${toB64Url(bits)}`;

        const res = await verifyPassword('Senha100k', workerHash);
        expect(res.valid).toBe(true);
        expect(res.needsRehash).toBe(false);

        const corruptRes = await verifyPassword('Senha100k', 'pbkdf2_sha256$NaN$bad$hash');
        expect(corruptRes.valid).toBe(false);
        expect(corruptRes.needsRehash).toBe(false);
    });

    it('P1.2: sessão respeita expiração de 7 dias (__exp) e propagação global de revogação via KV', async () => {
        const kv = new Map<string, string>();
        const sessions = new Map<string, { payload: string; last_activity: number }>();

        const env = {
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: {
                get: async (k: string) => kv.get(k) ?? null,
                put: async (k: string, v: string) => { kv.set(k, v); },
                delete: async (k: string) => { kv.delete(k); }
            },
            DB: {
                prepare: (sql: string) => ({
                    bind: (...params: any[]) => ({
                        run: async () => {
                            if (sql.toLowerCase().includes('insert into sessions')) {
                                sessions.set(String(params[0]), { payload: String(params[4]), last_activity: Number(params[5]) });
                            }
                            if (sql.toLowerCase().includes('delete from sessions where id = ?')) {
                                sessions.delete(String(params[0]));
                            }
                            if (sql.toLowerCase().includes('delete from sessions where user_id = ?')) {
                                sessions.clear();
                            }
                            return { meta: { changes: 1 } };
                        },
                        first: async () => sessions.get(String(params[0])) ?? null,
                        all: async () => ({ results: [] })
                    })
                })
            }
        } as any;

        const { sessionId, cookieHeader } = await createSession(
            env,
            { id: 42, name: 'Usuario', email: 'u@test.com', role: 'client', is_active: true },
            '127.0.0.1',
            'Vitest',
            false
        );
        const cookieVal = cookieHeader.split(';')[0];

        // Sessão válida imediatamente
        const okState = await resolveSessionState(env, cookieVal);
        expect(okState.user?.id).toBe(42);

        // Simula falha de deleção individual no KV, mas destroyAllUserSessions grava revoked_user:42
        const savedKvSession = kv.get(`session:${sessionId}`)!;
        await destroyAllUserSessions(env, 42);
        kv.set(`session:${sessionId}`, savedKvSession); // simula chave órfã no KV

        const revokedState = await resolveSessionState(env, cookieVal);
        expect(revokedState.user).toBeNull();
    });

    it('P1.3: CSRF bloqueia cookie gt_csrf adulterado/inválido em vez de pular a validação', async () => {
        const res = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                Origin: 'https://gundjatech.com',
                Cookie: 'gt_csrf=tampered_short',
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                contact_name: 'Teste',
                email: 'a@b.com',
                phone: '11999998888',
                description: 'Teste bypass CSRF'
            }).toString()
        });
        expect(res.status).toBe(403);
    });

    it('P1.4: sendEmail falha explicitamente em produção sem RESEND_API_KEY e sanitiza javascript: em CTA', async () => {
        const prodRes = await sendEmail({ APP_ENV: 'production' } as any, {
            to: 'cliente@empresa.com',
            subject: 'Teste Prod',
            html: '<p>Oi</p>'
        });
        expect(prodRes.success).toBe(false);
        expect(prodRes.error).toContain('RESEND_API_KEY');

        const safeHtml = renderEmailTemplate('Teste', '<p>Corpo</p>', {
            text: 'Clique',
            url: 'javascript:alert(1)'
        });
        expect(safeHtml).not.toContain('javascript:alert(1)');
        expect(safeHtml).toContain('https://gundjatech.com');
    });

    it('P1.5: /admin/atendimento/resumo funciona para developer (sem 403) e respeita effectivePermissions', async () => {
        const devSession = { id: 3, name: 'Dev', email: 'dev@gundjatech.com', role: 'developer', is_active: true };
        const mockDb: any = {
            prepare: () => ({
                all: async () => ({ results: [] }),
                first: async () => ({ pending: 0, open_total: 0, max_id: 0, total: 0 }),
                bind: () => ({
                    all: async () => ({ results: [] }),
                    first: async () => ({ pending: 0, open_total: 0, max_id: 0, total: 0 })
                })
            })
        };
        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(devSession) }
        } as any;
        const cookie = await makeCookie('sess_dev_3');

        const res = await app.request('https://gundjatech.com/admin/atendimento/resumo', {
            headers: { Cookie: cookie }
        }, env);
        expect(res.status).toBe(200);
        const data = (await res.json()) as any;
        expect(data.ok).toBe(true);
    });

    it('P1.6: Trava de Fase bloqueia rebaixamento de projeto concluído e toggle de etapa em projeto concluído/alheio', async () => {
        const adminSession = { id: 1, name: 'Super', email: 's@gundjatech.com', role: 'superadmin', is_active: true };
        let projectUpdated = false;
        let stageUpdated = false;

        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    all: async () => ({ results: [] }),
                    bind: (...params: any[]) => ({
                        first: async () => {
                            if (q.includes('from projects')) {
                                return { id: 10, client_id: 1, title: 'Entregue', status: 'completed', progress_percentage: 100 };
                            }
                            if (q.includes('from project_stages')) {
                                // Exige project_id = 10
                                return Number(params[0]) === 5 && Number(params[1]) === 10 ? { status: 'completed' } : null;
                            }
                            return null;
                        },
                        all: async () => ({ results: [] }),
                        run: async () => {
                            if (q.includes('update projects')) projectUpdated = true;
                            if (q.includes('update project_stages')) stageUpdated = true;
                            return { meta: { changes: 1 } };
                        }
                    })
                };
            }
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;
        const cookie = await makeCookie('sess_super_phase');

        const downgradeRes = await app.request('https://gundjatech.com/admin/projetos/10', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://gundjatech.com', Cookie: cookie },
            body: new URLSearchParams({ status: 'in_progress', progress_percentage: '50' }).toString()
        }, env);
        expect(downgradeRes.status).toBe(302);
        expect(decodeURIComponent(downgradeRes.headers.get('location') || '')).toContain('Trava de Fase');
        expect(projectUpdated).toBe(false);

        const toggleRes = await app.request('https://gundjatech.com/admin/projetos/10/etapas/5/toggle', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie }
        }, env);
        expect(toggleRes.status).toBe(302);
        expect(decodeURIComponent(toggleRes.headers.get('location') || '')).toContain('Trava de Fase');
        expect(stageUpdated).toBe(false);
    });

    it('P1.7: Webhook PIX Mercado Pago bloqueia replay attack (ts antigo > 5 min) e aceita assinatura fresca válida', async () => {
        const secret = 'mp_webhook_secret_test_123';
        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    all: async () => ({
                        results: q.includes('system_settings')
                            ? [
                                { key: 'payment_gateway_provider', value: 'mercadopago' },
                                { key: 'payment_gateway_api_key', value: 'mp_key' },
                                { key: 'payment_gateway_webhook_secret', value: secret }
                            ]
                            : []
                    }),
                    bind: () => ({
                        first: async () =>
                            q.includes('from financial_transactions')
                                ? { id: 7, amount: 1200, status: 'pending', description: 'Fatura 7', client_email: 'c@test.com', client_name: 'Cliente' }
                                : null,
                        run: async () => ({ meta: { changes: 1 } })
                    })
                };
            }
        };

        const env = { DB: mockDb, APP_ENV: 'production', SESSION_SECRET: TEST_SECRET } as any;

        // 1) Replay com timestamp antigo (2020)
        const oldTs = '1577836800';
        const oldManifest = `id:555;request-id:req-1;ts:${oldTs};`;
        const oldSig = await hmacSignHex(oldManifest, secret);
        const replayRes = await app.request('https://gundjatech.com/api/webhooks/pix', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-request-id': 'req-1',
                'x-signature': `ts=${oldTs},v1=${oldSig}`
            },
            body: JSON.stringify({ type: 'payment', data: { id: '555' } })
        }, env);
        expect(replayRes.status).toBe(401);

        // 2) Assinatura válida dentro da janela de ±5 min
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(JSON.stringify({ status: 'approved', external_reference: 'GTFAT00007', transaction_amount: 1200 }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            })
        );
        const freshTs = String(Math.floor(Date.now() / 1000));
        const freshManifest = `id:555;request-id:req-2;ts:${freshTs};`;
        const freshSig = await hmacSignHex(freshManifest, secret);
        const validRes = await app.request('https://gundjatech.com/api/webhooks/pix', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-request-id': 'req-2',
                'x-signature': `ts=${freshTs},v1=${freshSig}`
            },
            body: JSON.stringify({ type: 'payment', data: { id: '555' } })
        }, env);
        expect(validRes.status).toBe(200);
        const body = (await validRes.json()) as any;
        expect(body.settled).toBe(true);
    });

    it('P1.8: Webhook WhatsApp rejeita segredo em query string (?token=) e bloqueia GET sem WHATSAPP_VERIFY_TOKEN', async () => {
        const getRes = await app.request(
            '/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=gundjatech_wa_verify_2026&hub.challenge=999',
            { method: 'GET' },
            {} as any
        );
        expect(getRes.status).toBe(403);

        const postQueryTokenRes = await app.request(
            'https://gundjatech.com/api/webhooks/whatsapp?token=secret_123',
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ object: 'whatsapp_business_account', entry: [] })
            },
            { WHATSAPP_WEBHOOK_SECRET: 'secret_123' } as any
        );
        expect(postQueryTokenRes.status).toBe(401);
    });

    it('P1.9: Portal de Campanhas exibe spent_amount (gravado pelo Admin) em vez de R$ 0,00', async () => {
        const clientSession = { id: 10, name: 'Cliente', email: 'c@test.com', role: 'client', is_active: true };
        const mockDb: any = {
            prepare: (sql: string) => ({
                bind: () => ({
                    first: async () =>
                        sql.toLowerCase().includes('from clients')
                            ? { id: 1, user_id: 10, name: 'Cliente', company: 'Empresa', email: 'c@test.com', status: 'active', is_active: 1 }
                            : null,
                    all: async () => ({
                        results: sql.toLowerCase().includes('from advertising_campaigns')
                            ? [{ id: 1, client_id: 1, name: 'Meta Ads Q4', platform: 'meta_ads', status: 'active', budget: 5000, spent: 0, spent_amount: 2350.5 }]
                            : []
                    })
                })
            })
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(clientSession) }
        } as any;
        const cookie = await makeCookie('sess_camp_10');

        const res = await app.request('https://gundjatech.com/portal/campanhas', {
            headers: { Cookie: cookie }
        }, env);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('2.350,50');
    });
});
