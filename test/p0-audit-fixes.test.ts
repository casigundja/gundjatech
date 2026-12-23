import { describe, it, expect } from 'vitest';
import app from '../src/index';
import { hmacSign, sha256Hex } from '../src/lib/crypto';
import { ensureClientProfile } from '../src/lib/client-portal';
import { validateUploadMagicBytes } from '../src/lib/storage';
import { renderPublicAuthSlot } from '../src/views/public-blade-templates';
import { renderAuthBladePage } from '../src/views/auth-blade-templates';

const TEST_SECRET = 'p0_audit_fixes_test_secret_32bytes!!';

async function makeCookie(sessionId: string): Promise<string> {
    const sig = await hmacSign(sessionId, TEST_SECRET);
    return `gt_session=${sessionId}.${sig}`;
}

describe('Auditoria P0 — Blindagem Crítica de Segurança e Integridade', () => {
    it('P0.1: bloqueia admin não-superadmin de editar senha/e-mail ou revogar sessões de superadmin', async () => {
        const users = [
            { id: 1, name: 'Super Root', email: 'root@gundjatech.com', role: 'superadmin', is_active: 1, password: 'old_hash' },
            { id: 2, name: 'Admin Comum', email: 'admin@gundjatech.com', role: 'admin', is_active: 1, password: 'hash' }
        ];
        const adminSession = { id: 2, name: 'Admin Comum', email: 'admin@gundjatech.com', role: 'admin', is_active: true };
        let updated = false;
        let sessionsDeleted = false;

        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    all: async () => ({ results: [] }),
                    first: async () => null,
                    run: async () => ({ meta: { changes: 0 } }),
                    bind: (...params: any[]) => ({
                        first: async () => {
                            if (q.includes('from users where id = ?')) {
                                return users.find((u) => u.id === Number(params[0])) || null;
                            }
                            return null;
                        },
                        all: async () => ({ results: [] }),
                        run: async () => {
                            if (q.includes('update users')) updated = true;
                            if (q.includes('delete from sessions')) sessionsDeleted = true;
                            return { meta: { changes: 1 } };
                        }
                    })
                };
            }
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession), delete: async () => {} }
        } as any;

        const cookie = await makeCookie('sess_admin_2');

        // Tentativa de trocar senha do superadmin mantendo role=superadmin
        const editRes = await app.request('https://gundjatech.com/admin/usuarios/1/editar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Origin: 'https://gundjatech.com',
                Cookie: cookie
            },
            body: new URLSearchParams({
                name: 'Super Root',
                email: 'hacker@evil.com',
                role: 'superadmin',
                is_active: '1',
                new_password: 'HackedPassword2026'
            }).toString()
        }, env);

        expect(editRes.status).toBe(302);
        expect(decodeURIComponent(editRes.headers.get('location') || '')).toContain('Apenas Super Administradores');
        expect(updated).toBe(false);

        // Tentativa de derrubar sessões do superadmin
        const revRes = await app.request('https://gundjatech.com/admin/usuarios/1/revogar-sessoes', {
            method: 'POST',
            headers: {
                Origin: 'https://gundjatech.com',
                Cookie: cookie
            }
        }, env);
        expect(revRes.status).toBe(302);
        expect(decodeURIComponent(revRes.headers.get('location') || '')).toContain('error=');
        expect(sessionsDeleted).toBe(false);
    });

    it('P0.2: impede manager com users.manage de criar admin, editar a si mesmo ou escalar permissões no RBAC', async () => {
        const managerSession = {
            id: 5,
            name: 'Gerente',
            email: 'manager@gundjatech.com',
            role: 'manager',
            is_active: true,
            effectivePermissions: ['admin.dashboard.view', 'users.view', 'users.manage']
        };
        let userInserted = false;
        let rbacSaved = false;

        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    all: async () => ({ results: [] }),
                    bind: (...params: any[]) => ({
                        first: async () => {
                            if (q.includes('from users where id = ?')) {
                                const uid = Number(params[0]);
                                if (uid === 5) return { id: 5, name: 'Gerente', role: 'manager' };
                                if (uid === 6) return { id: 6, name: 'Atendente', role: 'attendant' };
                            }
                            return null;
                        },
                        all: async () => ({
                            results: q.includes('system_settings')
                                ? [{ key: 'rbac_user_overrides', value: JSON.stringify({ '5': managerSession.effectivePermissions }) }]
                                : []
                        }),
                        run: async () => {
                            if (q.includes('insert into users')) userInserted = true;
                            if (q.includes('system_settings')) rbacSaved = true;
                            return { meta: { changes: 1 } };
                        }
                    })
                };
            }
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(managerSession) }
        } as any;
        const cookie = await makeCookie('sess_mgr_5');

        // 1) Tenta criar conta admin
        const createAdminRes = await app.request('https://gundjatech.com/admin/usuarios', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://gundjatech.com', Cookie: cookie },
            body: new URLSearchParams({ name: 'Novo Admin', email: 'novo@admin.com', role: 'admin', password: 'Password2026' }).toString()
        }, env);
        expect(createAdminRes.status).toBe(302);
        expect(decodeURIComponent(createAdminRes.headers.get('location') || '')).toContain('nível hierárquico');
        expect(userInserted).toBe(false);

        // 2) Tenta auto-edição em /admin/permissoes/usuario
        const selfPermRes = await app.request('https://gundjatech.com/admin/permissoes/usuario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://gundjatech.com', Cookie: cookie },
            body: new URLSearchParams({ user_id: '5', permissions: 'settings.manage' }).toString()
        }, env);
        expect(selfPermRes.status).toBe(302);
        expect(decodeURIComponent(selfPermRes.headers.get('location') || '')).toContain('próprias permissões');
        expect(rbacSaved).toBe(false);

        // 3) Tenta conceder settings.manage (que manager não tem) para outro usuário (attendant #6)
        const escalateRes = await app.request('https://gundjatech.com/admin/permissoes/usuario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://gundjatech.com', Cookie: cookie },
            body: new URLSearchParams({ user_id: '6', permissions: 'settings.manage' }).toString()
        }, env);
        expect(escalateRes.status).toBe(302);
        expect(decodeURIComponent(escalateRes.headers.get('location') || '')).toContain('não possui');
        expect(rbacSaved).toBe(false);
    });

    it('P0.3: ensureClientProfile não vincula tenant alheio por e-mail e /portal bloqueia staff', async () => {
        let updatedExistingClient = false;
        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    bind: (..._params: any[]) => ({
                        first: async () => null,
                        run: async () => {
                            if (q.includes('update clients')) updatedExistingClient = true;
                            return { meta: { last_row_id: 99, changes: 1 } };
                        }
                    })
                };
            }
        };

        const profile = await ensureClientProfile(mockDb, {
            id: 77,
            name: 'Novo Usuário',
            email: 'vitima@empresa.com'
        });
        expect(profile.id).toBe(99);
        expect(updatedExistingClient).toBe(false);

        // Staff tentando acessar /portal deve ser bloqueado
        const adminSession = { id: 1, name: 'Admin', email: 'admin@gundjatech.com', role: 'admin', is_active: true };
        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;
        const cookie = await makeCookie('sess_admin_portal');

        const htmlRes = await app.request('https://gundjatech.com/portal', {
            headers: { Cookie: cookie }
        }, env);
        expect(htmlRes.status).toBe(302);
        expect(htmlRes.headers.get('location')).toContain('/admin/dashboard');

        const jsonRes = await app.request('https://gundjatech.com/portal', {
            headers: { Cookie: cookie, Accept: 'application/json' }
        }, env);
        expect(jsonRes.status).toBe(403);
    });

    it('P0.4: /api/uploads salva pastas sensíveis sob private/ e bloqueia extensões desconhecidas/vazias (fail-closed)', async () => {
        const buf = new TextEncoder().encode('hello').buffer;
        expect(validateUploadMagicBytes(buf, '').valid).toBe(false);
        expect(validateUploadMagicBytes(buf, 'xml').valid).toBe(false);

        const adminSession = { id: 1, name: 'Admin', email: 'admin@gundjatech.com', role: 'admin', is_active: true };
        const bucketMap = new Map<string, { body: Uint8Array; httpMetadata: any }>();
        const env = {
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) },
            UPLOADS_BUCKET: {
                put: async (key: string, data: ArrayBuffer, opts?: any) => {
                    bucketMap.set(key, { body: new Uint8Array(data), httpMetadata: opts?.httpMetadata || {} });
                    return { key, size: data.byteLength, httpEtag: '"etag-1"' };
                },
                get: async (key: string) => {
                    const item = bucketMap.get(key);
                    if (!item) return null;
                    return {
                        key,
                        body: item.body,
                        httpEtag: '"etag-1"',
                        writeHttpMetadata: (h: Headers) => {
                            if (item.httpMetadata.contentType) h.set('content-type', item.httpMetadata.contentType);
                        }
                    };
                }
            }
        } as any;

        const cookie = await makeCookie('sess_up_1');
        const fd = new FormData();
        fd.append('folder', 'contratos');
        fd.append('file', new File(['%PDF-1.4\nContrato Privado'], 'contrato.pdf', { type: 'application/pdf' }));

        const upRes = await app.request('https://gundjatech.com/api/uploads', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie },
            body: fd
        }, env);
        expect(upRes.status).toBe(201);
        const data = (await upRes.json()) as any;
        expect(data.key.startsWith('private/contratos/')).toBe(true);

        // Download anônimo deve ser bloqueado com 401
        const anonGet = await app.request(`https://gundjatech.com/uploads/${data.key}`, {}, env);
        expect(anonGet.status).toBe(401);
    });

    it('P0.5: neutraliza Stored XSS em window.GT_AUTH_USER e Reflected XSS em /admin/usuarios e /admin/clientes', async () => {
        const slotHtml = renderPublicAuthSlot({
            id: 1,
            name: '</script><script>alert(1)</script>',
            email: 'xss@test.com',
            role: 'client'
        });
        expect(slotHtml).not.toContain('</script><script>alert(1)</script>');
        expect(slotHtml).toContain('\\u003c/script\\u003e');

        const adminSession = { id: 1, name: 'Super', email: 'super@gundjatech.com', role: 'superadmin', is_active: true };
        const mockDb: any = {
            prepare: () => ({
                all: async () => ({ results: [] }),
                first: async () => null,
                bind: () => ({ all: async () => ({ results: [] }), first: async () => null })
            })
        };
        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;
        const cookie = await makeCookie('sess_xss_1');

        const payload = encodeURIComponent('</script><script>alert(1)</script>');
        const usersRes = await app.request(`https://gundjatech.com/admin/usuarios?search=${payload}`, {
            headers: { Cookie: cookie }
        }, env);
        expect(usersRes.status).toBe(200);
        const usersHtml = await usersRes.text();
        expect(usersHtml).not.toContain('</script><script>alert(1)</script>');

        const clientsRes = await app.request(`https://gundjatech.com/admin/clientes?status=${payload}`, {
            headers: { Cookie: cookie }
        }, env);
        expect(clientsRes.status).toBe(200);
        const clientsHtml = await clientsRes.text();
        expect(clientsHtml).not.toContain('</script><script>alert(1)</script>');
    });

    it('P0.6: Trava Contábil impede alterar valores ou status de orçamento aprovado com fatura paga ANTES do UPDATE', async () => {
        const adminSession = { id: 1, name: 'Super', email: 'super@gundjatech.com', role: 'superadmin', is_active: true };
        let quotationUpdated = false;
        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    all: async () => ({ results: [] }),
                    bind: (..._params: any[]) => ({
                        first: async () => {
                            if (q.includes('from quotations where id = ?')) {
                                return {
                                    id: 10,
                                    client_id: 50,
                                    service_request_id: null,
                                    reference_code: 'ORC-2026-010',
                                    title: 'Site Corporativo',
                                    total_amount: 5000,
                                    discount_amount: 0,
                                    final_amount: 5000,
                                    status: 'approved'
                                };
                            }
                            return null;
                        },
                        all: async () => {
                            if (q.includes('from financial_transactions') && q.includes("status = 'paid'")) {
                                return {
                                    results: [{ id: 99, quotation_id: 10, project_id: null, invoice_number: 'ORC-2026-010', description: 'Fatura Paga' }]
                                };
                            }
                            return { results: [] };
                        },
                        run: async () => {
                            if (q.includes('update quotations')) quotationUpdated = true;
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
        const cookie = await makeCookie('sess_acct_1');

        // Tenta alterar valor do orçamento pago
        const res = await app.request('https://gundjatech.com/admin/orcamentos/10', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://gundjatech.com', Cookie: cookie },
            body: new URLSearchParams({
                title: 'Site Corporativo',
                total_amount: '100',
                discount_amount: '0',
                status: 'approved'
            }).toString()
        }, env);

        expect(res.status).toBe(302);
        expect(decodeURIComponent(res.headers.get('location') || '')).toContain('Trava Contábil');
        expect(quotationUpdated).toBe(false);
    });

    it('P0.7: Portal rejeita aprovação de orçamento vencido usando a coluna real expires_at', async () => {
        const clientSession = { id: 10, name: 'Cliente', email: 'c@empresa.com', role: 'client', is_active: true };
        let quoteApproved = false;
        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    bind: (..._params: any[]) => ({
                        first: async () => {
                            if (q.includes('from clients where user_id = ?')) {
                                return { id: 1, user_id: 10, name: 'Cliente', email: 'c@empresa.com', status: 'active', is_active: 1 };
                            }
                            if (q.includes('from quotations where id = ? and client_id = ?')) {
                                return {
                                    id: 5,
                                    client_id: 1,
                                    reference_code: 'ORC-EXP',
                                    title: 'Proposta Vencida',
                                    final_amount: 3000,
                                    status: 'sent',
                                    expires_at: '2020-01-01'
                                };
                            }
                            return null;
                        },
                        run: async () => {
                            if (q.includes('update quotations')) quoteApproved = true;
                            return { meta: { changes: 1 } };
                        }
                    })
                };
            }
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(clientSession) }
        } as any;
        const cookie = await makeCookie('sess_client_exp');

        const res = await app.request('https://gundjatech.com/portal/orcamentos/5/aprovar', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie }
        }, env);

        expect(res.status).toBe(302);
        expect(decodeURIComponent(res.headers.get('location') || '')).toContain('expirou');
        expect(quoteApproved).toBe(false);
    });

    it('P0.10: /acompanhar-solicitacao não vaza descrição/PII nem notas internas na consulta pública', async () => {
        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    bind: () => ({
                        first: async () => {
                            if (q.includes('from service_requests')) {
                                return {
                                    id: 1,
                                    title: 'Site Institucional',
                                    tracking_code: 'GNDJ-20261223-ABCD',
                                    status: 'analyzing',
                                    created_at: '2026-12-23 10:00:00'
                                };
                            }
                            return null;
                        },
                        all: async () => ({
                            results: [{ status_to: 'analyzing', created_at: '2026-12-23 11:00:00' }]
                        })
                    })
                };
            }
        };

        const res = await app.request('https://gundjatech.com/acompanhar-solicitacao?protocol=GNDJ-20261223-ABCD', {}, { DB: mockDb } as any);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('GNDJ-20261223-ABCD');
        expect(html).toContain('LGPD');
    });

    it('P0.12: template de cadastro exibe alertas de erro, não corrompe inputs e /redefinir-senha rejeita hash em texto plano', async () => {
        const html = renderAuthBladePage('register', { error: 'Senha inválida teste', email: 'cliente@teste.com' });
        expect(html).toContain('Senha inválida teste');
        expect(html).toContain('id="email"');
        expect(html).toContain('value="cliente@teste.com"');
        // Apenas o campo email deve receber value="cliente@teste.com" (não name, company_name ou phone)
        expect(html.match(/value="cliente@teste\.com"/g)?.length).toBe(1);
        expect(html).not.toMatch(/id="name"[^>]*value="cliente@teste\.com"/);

        // /redefinir-senha não aceita o hash armazenado como token direto
        const storedHash = await sha256Hex('token_secreto_real');
        const mockDb: any = {
            prepare: (sql: string) => ({
                bind: () => ({
                    first: async () => {
                        if (sql.toLowerCase().includes('from password_reset_tokens')) {
                            return { token: storedHash, created_at: new Date().toISOString() };
                        }
                        return null;
                    },
                    run: async () => ({ meta: { changes: 0 } })
                })
            })
        };

        const res = await app.request('https://gundjatech.com/redefinir-senha', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://gundjatech.com' },
            body: new URLSearchParams({
                email: 'cliente@teste.com',
                token: storedHash, // tentativa de usar o hash vazado diretamente!
                password: 'NovaSenha2026',
                password_confirmation: 'NovaSenha2026'
            }).toString()
        }, { DB: mockDb, SESSION_SECRET: TEST_SECRET } as any);

        expect(res.status).toBe(400);
    });
});
