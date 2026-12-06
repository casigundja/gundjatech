import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import crypto from 'node:crypto';
import app from '../src/index';
import { hmacSign } from '../src/lib/crypto';
import { createUser } from '../src/lib/users';
import { validatePasswordPolicy } from '../src/lib/password';
import { logActivity, sanitizeAuditMetadata } from '../src/lib/audit';
import { validateUploadMagicBytes } from '../src/lib/storage';

const TEST_SECRET = 'test_secret_hardening_p0_p1_32bytes!';

async function createAdminCookie(sessionId = 'sess_admin_hardening') {
    const sig = await hmacSign(sessionId, TEST_SECRET);
    return `gt_session=${sessionId}.${sig}`;
}

describe('Auditoria RACHI -> GundjaTech: Blindagem Fase 1 (P0) & Fase 2 (P1)', () => {
    it('P0 Cache: envia Cache-Control: private, no-store e Vary: Cookie em HTML público e rotas sensíveis, preservando sitemap.xml público', async () => {
        for (const path of ['/', '/login', '/solicitar-orcamento', '/solicitar-servico']) {
            const res = await app.request(`https://gundjatech.com${path}`);
            expect(res.status).toBe(200);
            expect(res.headers.get('cache-control')).toContain('private');
            expect(res.headers.get('cache-control')).toContain('no-store');
            expect(res.headers.get('pragma')).toBe('no-cache');
            expect((res.headers.get('vary') || '').toLowerCase()).toContain('cookie');
        }

        const sitemap = await app.request('https://gundjatech.com/sitemap.xml');
        expect(sitemap.status).toBe(200);
        expect(sitemap.headers.get('cache-control')).toContain('public');
    });

    it('P0 /admin/servicos: persiste base_price/price/price_starting_at sincronizados, respeita checkbox is_active desmarcado e deduplica slug', async () => {
        const servicesTable: Array<{
            id: number;
            name: string;
            title: string;
            slug: string;
            category: string;
            base_price: number;
            price: number;
            price_starting_at: number;
            short_description: string | null;
            summary: string | null;
            is_active: number;
        }> = [
            {
                id: 1,
                name: 'Criação de Sites',
                title: 'Criação de Sites',
                slug: 'criacao-de-sites',
                category: 'sites',
                base_price: 5000,
                price: 5000,
                price_starting_at: 5000,
                short_description: 'Existente',
                summary: 'Existente',
                is_active: 1
            }
        ];

        const adminSession = {
            id: 1,
            name: 'Admin Teste',
            email: 'admin@gundjatech.com',
            role: 'admin',
            is_active: true
        };

        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    bind: (...params: any[]) => ({
                        first: async () => {
                            if (q.includes('from sessions')) {
                                return {
                                    payload: JSON.stringify(adminSession),
                                    last_activity: Math.floor(Date.now() / 1000)
                                };
                            }
                            if (q.includes('from services where slug = ?')) {
                                return servicesTable.find((s) => s.slug === String(params[0])) || null;
                            }
                            return null;
                        },
                        all: async () => ({ results: [] }),
                        run: async () => {
                            if (q.includes('insert into services')) {
                                const id = servicesTable.length + 1;
                                servicesTable.push({
                                    id,
                                    name: params[0],
                                    title: params[1],
                                    slug: params[2],
                                    category: params[3],
                                    base_price: params[4],
                                    price: params[5],
                                    price_starting_at: params[6],
                                    short_description: params[7],
                                    summary: params[8],
                                    is_active: params[10]
                                });
                                return { meta: { last_row_id: id, changes: 1 } };
                            }
                            return { meta: { changes: 1 } };
                        }
                    }),
                    all: async () => ({ results: servicesTable })
                };
            }
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;

        const cookie = await createAdminCookie();
        const form = new URLSearchParams({
            name: 'Criação de Sites',
            category_id: 'sites',
            base_price: '4800',
            short_description: 'Site corporativo rápido',
            is_active_submitted: '1' // checkbox is_active desmarcado!
        });

        const res = await app.request(
            'https://gundjatech.com/admin/servicos',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Origin: 'https://gundjatech.com',
                    Cookie: cookie
                },
                body: form.toString()
            },
            env
        );

        expect(res.status).toBe(302);
        expect(res.headers.get('location')).toContain('success=');
        expect(servicesTable.length).toBe(2);

        const created = servicesTable[1];
        expect(created.name).toBe('Criação de Sites');
        expect(created.title).toBe('Criação de Sites');
        expect(created.slug).toBe('criacao-de-sites-2');
        expect(created.base_price).toBe(4800);
        expect(created.price).toBe(4800);
        expect(created.price_starting_at).toBe(4800);
        expect(created.short_description).toBe('Site corporativo rápido');
        expect(created.is_active).toBe(0);
    });

    it('P0 Webhook Mercado Pago: aplica fail-closed (503) em produção quando webhookSecret não está configurado', async () => {
        const mockDb: any = {
            prepare: () => ({
                all: async () => ({
                    results: [
                        { key: 'payment_gateway_provider', value: 'mercadopago' },
                        { key: 'payment_gateway_api_key', value: 'mp_live_key' }
                    ]
                })
            })
        };

        const env = {
            DB: mockDb,
            APP_ENV: 'production',
            SESSION_SECRET: TEST_SECRET
        } as any;

        const res = await app.request(
            'https://gundjatech.com/api/webhooks/pix',
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'payment', data: { id: '99887766' } })
            },
            env
        );

        expect(res.status).toBe(503);
        const data = (await res.json()) as any;
        expect(data.ok).toBe(false);
    });

    it('P1 CSP & Three.js local: remove cdn.jsdelivr.net da CSP e valida integridade SHA-384 dos arquivos locais', async () => {
        const res = await app.request('https://gundjatech.com/');
        const csp = res.headers.get('content-security-policy') || '';
        expect(csp).not.toContain('cdn.jsdelivr.net');
        expect(csp).toContain("script-src 'self'");
        expect(csp).toContain("frame-ancestors 'none'");

        const cerebroSrc = fs.readFileSync('public/jsm/cerebro.63667b0ddd.js', 'utf8');
        expect(cerebroSrc).not.toContain('cdn.jsdelivr.net');
        expect(cerebroSrc).toContain('/jsm/vendor/three/');

        const checks = [
            {
                path: 'public/jsm/vendor/three/build/three.min.js',
                sri: 'sha384-x3prF3SjaDr6FDclmiWNe+jkwN2NHyR78PFfQOiN90L3ObaymXDx9iV3HMMczOYe'
            },
            {
                path: 'public/jsm/vendor/three/examples/js/loaders/GLTFLoader.js',
                sri: 'sha384-ySAReJnkztGVAhlPz6sLVMJCzNcqDRxaM250+KGxHkxijXAJBQ/zGh3h2n2ainlJ'
            }
        ];
        for (const item of checks) {
            const buf = fs.readFileSync(item.path);
            const hash = 'sha384-' + crypto.createHash('sha384').update(buf).digest('base64');
            expect(hash).toBe(item.sri);
        }
    });

    it('P1 Anti-CSRF Double-Submit + Fail-Closed em produção: injeta _csrf em formulários e bloqueia submissões inválidas', async () => {
        // 1) GET emite cookie gt_csrf e injeta _csrf + meta csrf-token no HTML
        const getRes = await app.request('https://gundjatech.com/solicitar-servico');
        expect(getRes.status).toBe(200);
        const setCookie = getRes.headers.get('set-cookie') || '';
        const matchCookie = setCookie.match(/gt_csrf=([a-zA-Z0-9_-]{32,128})/);
        expect(matchCookie).not.toBeNull();
        const csrfToken = matchCookie![1];

        const html = await getRes.text();
        expect(html).toContain(`<input type="hidden" name="_csrf" value="${csrfToken}">`);
        expect(html).toContain(`<meta name="csrf-token" content="${csrfToken}">`);

        // 2) POST com cookie gt_csrf mas SEM _csrf -> 403
        const badPost = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Origin: 'https://gundjatech.com',
                Cookie: `gt_csrf=${csrfToken}`
            },
            body: new URLSearchParams({
                contact_name: 'Teste CSRF',
                email: 'teste@exemplo.com',
                phone: '11999998888',
                description: 'Sem token'
            }).toString()
        });
        expect(badPost.status).toBe(403);

        // 3) POST urlencoded com _csrf válido -> 303 (sucesso + corpo preservado!)
        const okForm = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Origin: 'https://gundjatech.com',
                Cookie: `gt_csrf=${csrfToken}`
            },
            body: new URLSearchParams({
                _csrf: csrfToken,
                contact_name: 'Maria CSRF',
                email: 'maria@exemplo.com',
                phone: '11999998888',
                description: 'Com token válido'
            }).toString()
        });
        expect(okForm.status).toBe(303);
        expect(okForm.headers.get('location')).toMatch(/^\/solicitar-servico\?enviado=1&protocol=GNDJ-/);

        // 4) POST multipart/form-data com _csrf válido -> 303 (body clone não quebra parseBody!)
        const fd = new FormData();
        fd.append('_csrf', csrfToken);
        fd.append('contact_name', 'João Multipart');
        fd.append('email', 'joao@exemplo.com');
        fd.append('phone', '11988887777');
        fd.append('description', 'Teste multipart com token CSRF');
        const okMultipart = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                Origin: 'https://gundjatech.com',
                Cookie: `gt_csrf=${csrfToken}`
            },
            body: fd
        });
        expect(okMultipart.status).toBe(303);
        expect(okMultipart.headers.get('location')).toMatch(/^\/solicitar-servico\?enviado=1&protocol=GNDJ-/);

        // 5) Produção fail-closed: navegador sem Origin, Referer nem Sec-Fetch-Site -> 403
        const noOriginProd = await app.request(
            'https://gundjatech.com/solicitar-servico',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                    Cookie: `gt_csrf=${csrfToken}`
                },
                body: new URLSearchParams({
                    _csrf: csrfToken,
                    contact_name: 'Sem Origin',
                    email: 'sem@origin.com',
                    phone: '11988887777',
                    description: 'Teste fail-closed'
                }).toString()
            },
            { APP_ENV: 'production' } as any
        );
        expect(noOriginProd.status).toBe(403);
    });

    it('P1 HTML Limpo: remove comentários de desenvolvimento do HTML servido em / e /login', async () => {
        const homeHtml = await (await app.request('https://gundjatech.com/')).text();
        const loginHtml = await (await app.request('https://gundjatech.com/login')).text();
        expect(homeHtml).not.toContain('<!-- Desk surface -->');
        expect(homeHtml).not.toContain('<!-- Hanging Cybersecurity Padlock -->');
        expect(loginHtml).not.toContain('<!-- Left Panel:');
        expect(loginHtml).not.toContain('<!-- Right Panel:');
    });
});

describe('Auditoria RACHI (GPT) -> GundjaTech: Fase 2.5 — Qualidade & Integridade', () => {
    it('Cadastro vincula cliente existente sem duplicar linha em clients e associa service_requests', async () => {
        const users: any[] = [];
        const clients: any[] = [
            { id: 42, user_id: null, name: 'Ana Pré-Cadastrada', email: 'ana@empresa.com', phone: '11999990000', company: 'Empresa Ana', status: 'lead', is_active: 1 }
        ];
        const requests: any[] = [
            { id: 7, client_id: 42, user_id: null }
        ];

        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    bind: (...params: any[]) => ({
                        first: async () => {
                            if (q.includes('from clients where lower(email) = ? and user_id is null')) {
                                return clients.find((c) => c.email.toLowerCase() === String(params[0]).toLowerCase() && c.user_id == null) || null;
                            }
                            return null;
                        },
                        run: async () => {
                            if (q.includes('insert into users')) {
                                const id = users.length + 100;
                                users.push({ id, name: params[0], email: params[1], role: params[3] });
                                return { meta: { last_row_id: id, changes: 1 } };
                            }
                            if (q.includes('update clients')) {
                                const targetId = Number(params[4]);
                                const client = clients.find((c) => c.id === targetId);
                                if (client) {
                                    client.user_id = params[0];
                                    client.status = 'active';
                                }
                                return { meta: { changes: client ? 1 : 0 } };
                            }
                            if (q.includes('update service_requests set user_id = ?')) {
                                for (const req of requests) {
                                    if (req.client_id === Number(params[1]) && req.user_id == null) {
                                        req.user_id = params[0];
                                    }
                                }
                                return { meta: { changes: 1 } };
                            }
                            if (q.includes('insert into clients')) {
                                const id = clients.length + 1;
                                clients.push({ id, user_id: params[0], email: params[2] });
                                return { meta: { last_row_id: id, changes: 1 } };
                            }
                            return { meta: { changes: 0 } };
                        }
                    })
                };
            }
        };

        const created = await createUser(mockDb, {
            name: 'Ana Silva',
            email: 'ANA@empresa.com',
            passwordHash: 'pbkdf2_sha256$600000$salt$hash',
            role: 'client',
            phone: '11988887777',
            company: 'Empresa Ana'
        });

        expect(created.id).toBe(100);
        expect(created.client_id).toBe(42);
        expect(clients.length).toBe(1); // Zero duplicação!
        expect(clients[0].user_id).toBe(100);
        expect(requests[0].user_id).toBe(100);
    });

    it('Política unificada de senha forte exige 8-128 caracteres com letras e números em /cadastro e /redefinir-senha', async () => {
        expect(validatePasswordPolicy('123456').valid).toBe(false);
        expect(validatePasswordPolicy('abcdefg').valid).toBe(false);
        expect(validatePasswordPolicy('somenteletras').valid).toBe(false);
        expect(validatePasswordPolicy('123456789').valid).toBe(false);
        expect(validatePasswordPolicy('a'.repeat(129) + '1').valid).toBe(false);
        expect(validatePasswordPolicy('Senha2026').valid).toBe(true);

        const weakRegister = await app.request('https://gundjatech.com/cadastro', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Accept: 'application/json',
                Origin: 'https://gundjatech.com'
            },
            body: new URLSearchParams({
                name: 'Cliente Fraco',
                email: 'fraco@empresa.com',
                password: 'abc123' // 6 chars — agora rejeitado
            }).toString()
        });
        expect(weakRegister.status).toBe(422);

        const weakReset = await app.request('https://gundjatech.com/redefinir-senha', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Accept: 'application/json',
                Origin: 'https://gundjatech.com'
            },
            body: new URLSearchParams({
                token: 'token_qualquer',
                email: 'cliente@empresa.com',
                password: 'apenasletras' // sem números — rejeitado
            }).toString()
        });
        expect(weakReset.status).toBe(422);
    });

    it('Auditoria centralizada grava em activity_logs com redação de segredos e remove referência quebrada a audit_logs', async () => {
        const portalSrc = fs.readFileSync('src/routes/portal.tsx', 'utf8');
        expect(portalSrc).not.toContain('INTO audit_logs');

        const sanitized = sanitizeAuditMetadata({
            email: 'admin@gundjatech.com',
            password: 'super_secret_password',
            nested: {
                api_key: 'sk-12345',
                webhook_token: 'tok_999',
                safeField: 'visivel'
            }
        }) as any;
        expect(sanitized.email).toBe('admin@gundjatech.com');
        expect(sanitized.password).toBe('[REDACTED]');
        expect(sanitized.nested.api_key).toBe('[REDACTED]');
        expect(sanitized.nested.webhook_token).toBe('[REDACTED]');
        expect(sanitized.nested.safeField).toBe('visivel');

        const insertedLogs: any[] = [];
        const mockDb: any = {
            prepare: (sql: string) => ({
                bind: (...params: any[]) => ({
                    run: async () => {
                        if (sql.toLowerCase().includes('insert into activity_logs')) {
                            insertedLogs.push(params);
                        }
                        return { meta: { changes: 1 } };
                    }
                })
            })
        };

        await logActivity(mockDb, {
            userId: 1,
            action: 'admin.settings_updated',
            modelType: 'SystemSetting',
            ipAddress: '203.0.113.10',
            userAgent: 'Vitest/1.0',
            metadata: { updated_keys: ['company_name'], secret_token: 'nao_vazar' }
        });

        expect(insertedLogs.length).toBe(1);
        expect(insertedLogs[0][1]).toBe('admin.settings_updated');
        expect(insertedLogs[0][6]).toContain('[REDACTED]');
        expect(insertedLogs[0][6]).not.toContain('nao_vazar');
    });

    it('Trava de integridade impede excluir serviço vinculado a service_requests e permite excluir serviço sem histórico', async () => {
        const adminSession = {
            id: 1,
            name: 'Admin Teste',
            email: 'admin@gundjatech.com',
            role: 'admin',
            is_active: true
        };
        const deletedIds: number[] = [];
        const auditActions: string[] = [];

        const mockDb: any = {
            prepare: (sql: string) => {
                const q = sql.toLowerCase();
                return {
                    bind: (...params: any[]) => ({
                        first: async () => {
                            if (q.includes('from sessions')) {
                                return { payload: JSON.stringify(adminSession), last_activity: Math.floor(Date.now() / 1000) };
                            }
                            if (q.includes('from service_requests where service_id = ?')) {
                                // Serviço 10 tem 3 solicitações; serviço 11 não tem nenhuma
                                return { cnt: Number(params[0]) === 10 ? 3 : 0 };
                            }
                            return null;
                        },
                        all: async () => ({ results: [] }),
                        run: async () => {
                            if (q.includes('delete from services where id = ?')) {
                                deletedIds.push(Number(params[0]));
                            }
                            if (q.includes('insert into activity_logs')) {
                                auditActions.push(String(params[1]));
                            }
                            return { meta: { changes: 1 } };
                        }
                    }),
                    all: async () => ({ results: [] })
                };
            }
        };

        const env = {
            DB: mockDb,
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) }
        } as any;
        const cookie = await createAdminCookie();

        const blockedRes = await app.request('https://gundjatech.com/admin/servicos/10/excluir', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie }
        }, env);
        expect(blockedRes.status).toBe(302);
        expect(blockedRes.headers.get('location')).toContain('error=');
        expect(deletedIds).toEqual([]);

        const allowedRes = await app.request('https://gundjatech.com/admin/servicos/11/excluir', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie }
        }, env);
        expect(allowedRes.status).toBe(302);
        expect(allowedRes.headers.get('location')).toContain('success=');
        expect(deletedIds).toEqual([11]);
        expect(auditActions).toContain('admin.service_deleted');
    });

    it('Validação real de magic bytes rejeita script/falso PDF em /api/uploads e aceita PDF legítimo', async () => {
        const fakePdfBuf = new TextEncoder().encode('<script>alert(1)</script>').buffer;
        expect(validateUploadMagicBytes(fakePdfBuf, 'pdf').valid).toBe(false);

        const exeBytes = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]).buffer;
        expect(validateUploadMagicBytes(exeBytes, 'txt').valid).toBe(false);

        const realPdfBuf = new TextEncoder().encode('%PDF-1.7\n1 0 obj\n').buffer;
        expect(validateUploadMagicBytes(realPdfBuf, 'pdf')).toEqual({
            valid: true,
            detectedContentType: 'application/pdf'
        });

        const adminSession = {
            id: 1,
            name: 'Admin Teste',
            email: 'admin@gundjatech.com',
            role: 'admin',
            is_active: true
        };
        const storedKeys: string[] = [];
        const env = {
            SESSION_SECRET: TEST_SECRET,
            KV_SESSIONS: { get: async () => JSON.stringify(adminSession) },
            UPLOADS_BUCKET: {
                put: async (key: string) => {
                    storedKeys.push(key);
                    return { key, size: 16, httpEtag: 'etag-1' };
                }
            }
        } as any;
        const cookie = await createAdminCookie();

        // Falso PDF com script disfarçado -> 422
        const badFd = new FormData();
        badFd.append('file', new File(['<script>alert("xss")</script>'], 'fatura.pdf', { type: 'application/pdf' }));
        const badRes = await app.request('https://gundjatech.com/api/uploads', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie },
            body: badFd
        }, env);
        expect(badRes.status).toBe(422);
        expect(storedKeys.length).toBe(0);

        // PDF real com cabeçalho %PDF- -> 201
        const goodFd = new FormData();
        goodFd.append('file', new File(['%PDF-1.4\nConteudo valido'], 'proposta.pdf', { type: 'application/pdf' }));
        const goodRes = await app.request('https://gundjatech.com/api/uploads', {
            method: 'POST',
            headers: { Origin: 'https://gundjatech.com', Cookie: cookie },
            body: goodFd
        }, env);
        expect(goodRes.status).toBe(201);
        expect(storedKeys.length).toBe(1);
    });
});
