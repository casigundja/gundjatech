import { describe, it, expect } from 'vitest';
import app from '../src/index';

function createFacebookLpMockEnv() {
    const insertedClients: any[] = [];
    const insertedRequests: any[] = [];
    const insertedHistories: any[] = [];

    const mockServices = [
        {
            id: 10,
            name: 'Site Institucional Corporativo',
            slug: 'site-institucional-premium',
            category: 'sites',
            summary: 'Sites sob medida rápidos e modernos.'
        },
        {
            id: 11,
            name: 'Loja Virtual & E-commerce',
            slug: 'loja-virtual-alta-conversao',
            category: 'ecommerce',
            summary: 'E-commerce completo de alta conversão.'
        }
    ];

    const mockDb: any = {
        prepare: (sql: string) => {
            const runQuery = (params: any[]) => ({
                all: async () => {
                    if (sql.includes('FROM services') && sql.includes('is_active = 1')) {
                        return { results: mockServices };
                    }
                    if (sql.includes('FROM system_settings')) {
                        return {
                            results: [
                                { key: 'company_whatsapp', value: '5519953248420' },
                                { key: 'company_email', value: 'contato@gundjatech.com' }
                            ]
                        };
                    }
                    return { results: [] };
                },
                first: async () => {
                    if (sql.includes('FROM services WHERE id = ?')) {
                        return mockServices.find((s) => s.id === Number(params[0])) || null;
                    }
                    if (sql.includes('FROM services WHERE slug = ?')) {
                        return mockServices.find((s) => s.slug === String(params[0])) || null;
                    }
                    if (sql.includes('FROM clients WHERE lower(email) = ?')) {
                        return insertedClients.find((cl) => cl.email === String(params[0]).toLowerCase()) || null;
                    }
                    if (sql.includes('FROM service_requests') && sql.includes('WHERE protocol = ?')) {
                        return (
                            insertedRequests.find(
                                (r) => r.protocol === String(params[0]) || r.tracking_code === String(params[1])
                            ) || null
                        );
                    }
                    return null;
                },
                run: async () => {
                    if (sql.includes('INSERT INTO clients')) {
                        const id = insertedClients.length + 1;
                        insertedClients.push({
                            id,
                            name: params[0],
                            email: params[1],
                            phone: params[2],
                            company: params[3]
                        });
                        return { meta: { last_row_id: id } };
                    }
                    if (sql.includes('INSERT INTO service_requests')) {
                        const id = insertedRequests.length + 1;
                        insertedRequests.push({
                            id,
                            protocol: params[0],
                            tracking_code: params[1],
                            client_id: params[2],
                            service_id: params[3],
                            name: params[4],
                            company: params[5],
                            email: params[6],
                            phone: params[7],
                            title: params[8],
                            service_title: params[9],
                            description: params[10],
                            briefing: params[11],
                            priority: params[12],
                            internal_notes: params[13]
                        });
                        return { meta: { last_row_id: id } };
                    }
                    if (sql.includes('INSERT INTO request_status_histories')) {
                        insertedHistories.push({
                            service_request_id: params[0],
                            notes: params[1],
                            comment: params[2]
                        });
                        return { meta: { last_row_id: insertedHistories.length } };
                    }
                    return { meta: { last_row_id: 1 } };
                }
            });

            return {
                ...runQuery([]),
                bind: (...params: any[]) => runQuery(params)
            };
        }
    };

    return {
        env: {
            DB: mockDb,
            APP_URL: 'https://gundjatech.com',
            SESSION_SECRET: 'test_secret_32bytes_minimum_value!'
        } as any,
        insertedClients,
        insertedRequests,
        insertedHistories
    };
}

describe('Landing Page de Solicitação de Serviço para Facebook (/solicitar-servico)', () => {
    it('deve renderizar GET /solicitar-servico com layout oficial do site, modelos padrão e OpenGraph Facebook', async () => {
        const res = await app.request('https://gundjatech.com/solicitar-servico');
        expect(res.status).toBe(200);
        const html = await res.text();

        expect(html).toContain('<!doctype html>');
        expect(html).toContain('/css/sinnapse-interna.css');
        expect(html).toContain('class="hm-contato ct-topo"');
        expect(html).toContain('class="form hm-form"');
        expect(html).toContain('class="garantias ct-canais"');
        expect(html).toContain('class="secao centro hm-faq"');
        expect(html).toContain('property="og:title"');
        expect(html).toContain('property="og:description"');
        expect(html).toContain('property="og:image"');
        expect(html).toContain('https://gundjatech.com/img/og-gundjatech.jpg?v=gt2');
        expect(html).toContain('Solicite seu serviço');
        expect(html).toContain('data-initial-step="1"');
        expect(html).toContain('gt-wiz-cats');
        expect(html).toContain('name="contact_name"');
        expect(html).toContain('name="phone"');
        expect(html).toContain('name="email"');
        expect(html).toContain('name="description"');
        expect(html).toContain('name="service_choice"');
        expect(html).toContain('name="website_hp"');
    });

    it('deve redirecionar atalhos /fb e /facebook para /solicitar-servico preservando UTMs e serviço', async () => {
        const fbRes = await app.request('https://gundjatech.com/fb?servico=loja-virtual-alta-conversao&utm_campaign=campanha_fb');
        expect(fbRes.status).toBe(302);
        const fbLoc = fbRes.headers.get('location') || '';
        expect(fbLoc).toContain('/solicitar-servico?');
        expect(fbLoc).toContain('utm_source=facebook');
        expect(fbLoc).toContain('servico=loja-virtual-alta-conversao');
        expect(fbLoc).toContain('utm_campaign=campanha_fb');

        const facebookRes = await app.request('https://gundjatech.com/facebook');
        expect(facebookRes.status).toBe(302);
        expect(facebookRes.headers.get('location')).toContain('/solicitar-servico?');
        expect(facebookRes.headers.get('location')).toContain('utm_source=facebook');
    });

    it('deve pré-selecionar o serviço e preencher campos UTM quando acessado com parâmetros do Facebook', async () => {
        const { env } = createFacebookLpMockEnv();
        const res = await app.request(
            'https://gundjatech.com/solicitar-servico?servico=loja-virtual-alta-conversao&utm_source=facebook&utm_campaign=anuncio_ecommerce&fbclid=FB123456',
            undefined,
            env
        );
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('name="utm_source" value="facebook"');
        expect(html).toContain('name="utm_campaign" value="anuncio_ecommerce"');
        expect(html).toContain('name="fbclid" value="FB123456"');
        expect(html).toContain('name="service_id" value="11"');
        expect(html).toContain('data-initial-step="2"');
        expect(html).toContain('gt-wiz-change-btn');
    });

    it('deve retornar 422 via JSON ou redirecionar com erro via HTML quando faltar dados obrigatórios', async () => {
        const jsonRes = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                Origin: 'https://gundjatech.com'
            },
            body: JSON.stringify({
                contact_name: 'Ana',
                email: 'email-invalido',
                phone: '123',
                description: ''
            })
        });
        expect(jsonRes.status).toBe(422);

        const formData = new URLSearchParams({
            contact_name: '',
            email: 'ana@exemplo.com',
            phone: '11999998888',
            description: ''
        });
        const htmlRes = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Origin: 'https://gundjatech.com'
            },
            body: formData.toString()
        });
        expect(htmlRes.status).toBe(303);
        expect(htmlRes.headers.get('location')).toContain('/solicitar-servico?error=');
    });

    it('deve descartar silenciosamente bots via honeypot website_hp sem gravar no banco', async () => {
        const { env, insertedClients, insertedRequests } = createFacebookLpMockEnv();
        const res = await app.request(
            'https://gundjatech.com/solicitar-servico',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    Origin: 'https://gundjatech.com'
                },
                body: JSON.stringify({
                    contact_name: 'Bot Spam',
                    email: 'bot@spam.invalid',
                    phone: '11999990000',
                    description: 'Spam automático',
                    website_hp: 'https://spam.invalid'
                })
            },
            env
        );

        expect(res.status).toBe(200);
        expect(insertedClients.length).toBe(0);
        expect(insertedRequests.length).toBe(0);
    });

    it('deve persistir lead do Facebook no D1 com protocolo, prioridade urgente, UTM e redirecionar para confirmação', async () => {
        const { env, insertedClients, insertedRequests, insertedHistories } = createFacebookLpMockEnv();

        const form = new URLSearchParams({
            contact_name: 'João Baptista',
            company_name: 'Baptista Comércio',
            email: 'joao@baptista.ao',
            phone: '+244 923 456 789',
            service_choice: 'loja-virtual-alta-conversao',
            service_id: '11',
            service_name: 'Loja Virtual & E-commerce',
            urgency: 'urgente',
            description: 'Quero criar uma loja online com catálogo | checkout WhatsApp e pagamentos.',
            origem: 'Facebook',
            utm_source: 'facebook',
            utm_medium: 'social_bio',
            utm_campaign: 'botao_pagina_fb',
            fbclid: 'IwAR_test_fbclid'
        });

        const postRes = await app.request(
            'https://gundjatech.com/solicitar-servico',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Origin: 'https://gundjatech.com'
                },
                body: form.toString()
            },
            env
        );

        expect(postRes.status).toBe(303);
        const location = postRes.headers.get('location') || '';
        expect(location).toMatch(/^\/solicitar-servico\?enviado=1&protocol=GNDJ-\d{8}-[A-Z0-9]{4}$/);

        expect(insertedClients.length).toBe(1);
        expect(insertedClients[0].email).toBe('joao@baptista.ao');

        expect(insertedRequests.length).toBe(1);
        const saved = insertedRequests[0];
        expect(saved.service_id).toBe(11);
        expect(saved.priority).toBe('high');
        expect(saved.service_title).toBe('Loja Virtual & E-commerce — Baptista Comércio');
        expect(saved.description).toContain('Canal: Facebook (Landing Page)');
        expect(saved.description).toContain('Urgência: Urgente (esta semana)');
        expect(saved.description).toContain('Campanha: botao_pagina_fb');
        expect(saved.internal_notes).toContain('fbclid=IwAR_test_fbclid');
        // 1 registro de criação + 1 registro de status de entrega (E-mail / WhatsApp) na timeline
        expect(insertedHistories.length).toBe(2);

        // Acessar a tela de confirmação (Thank-You no modelo oficial .hm-form.enviado + .gt-protocol-receipt)
        const confirmRes = await app.request(`https://gundjatech.com${location}`, undefined, env);
        expect(confirmRes.status).toBe(200);
        const confirmHtml = await confirmRes.text();
        expect(confirmHtml).toContain('class="form hm-form enviado"');
        expect(confirmHtml).toContain('class="gt-protocol-receipt"');
        expect(confirmHtml).toContain('Solicitação enviada com sucesso!');
        expect(confirmHtml).toContain(saved.protocol);
        expect(confirmHtml).toContain('Agilizar atendimento no WhatsApp');
        expect(confirmHtml).toContain('wa.me/5519953248420');
        expect(confirmHtml).toContain(`/acompanhar-solicitacao?protocol=${saved.protocol}`);
        // Garante que dados pessoais sensíveis (e-mail/telefone do cliente) não vazam na tela pública por protocolo
        expect(confirmHtml).not.toContain('joao@baptista.ao');
        expect(confirmHtml).not.toContain('+244 923 456 789');
    });

    it('deve bloquear submissão cross-site via proteção CSRF em POST /solicitar-servico', async () => {
        const res = await app.request('https://gundjatech.com/solicitar-servico', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Origin: 'https://evil-site.example'
            },
            body: 'contact_name=Teste&email=a@b.com&phone=11999999999&description=Teste'
        });

        expect(res.status).toBe(403);
    });

    it('deve incluir /solicitar-servico no sitemap.xml e aceitar ?protocolo= no rastreamento', async () => {
        const sitemapRes = await app.request('https://gundjatech.com/sitemap.xml');
        expect(sitemapRes.status).toBe(200);
        expect(await sitemapRes.text()).toContain('https://gundjatech.com/solicitar-servico');

        const trackRes = await app.request('https://gundjatech.com/acompanhar-solicitacao?protocolo=GNDJ-00000000-NONE');
        expect(trackRes.status).toBe(200);
        expect(await trackRes.text()).toContain('Nenhuma solicitação encontrada');
    });

    it('deve preencher nome, e-mail, telefone e empresa do usuário logado em /solicitar-servico a partir do D1', async () => {
        const { hmacSign } = await import('../src/lib/crypto');
        const secret = 'test_session_secret_prefill_123456';
        const sessionId = 'sess_prefill_user_1';
        const sig = await hmacSign(sessionId, secret);
        const cookie = `gt_session=${sessionId}.${sig}`;

        const sessionPayload = JSON.stringify({
            id: 77,
            name: 'Casimiro Gundja',
            email: 'casimirogundja@outlook.com',
            role: 'client',
            is_active: true
        });

        const env: any = {
            SESSION_SECRET: secret,
            APP_URL: 'https://gundjatech.com',
            KV_SESSIONS: {
                get: async (key: string) => (key === `session:${sessionId}` ? sessionPayload : null)
            },
            DB: {
                prepare(sql: string) {
                    const q = sql.toLowerCase();
                    return {
                        bind(..._args: any[]) {
                            return {
                                first: async () => {
                                    if (q.includes('from users where id =')) {
                                        return {
                                            name: 'Casimiro Gundja',
                                            email: 'casimirogundja@outlook.com',
                                            phone: '+244 935 229 296',
                                            company: 'GundjaTech Angola'
                                        };
                                    }
                                    return null;
                                },
                                all: async () => ({ results: [] })
                            };
                        },
                        first: async () => null,
                        all: async () => ({ results: [] })
                    };
                }
            }
        };

        const res = await app.request('https://gundjatech.com/solicitar-servico?servico=negomil-erp', {
            headers: { Cookie: cookie }
        }, env);
        expect(res.status).toBe(200);
        const html = await res.text();
        expect(html).toContain('value="Casimiro Gundja"');
        expect(html).toContain('value="casimirogundja@outlook.com"');
        expect(html).toContain('value="+244 935 229 296"');
        expect(html).toContain('value="GundjaTech Angola"');
        expect(html).toContain('isSelectedServiceErp()');
    });

    it('deve enviar protocolo simultaneamente por E-mail e WhatsApp cadastrados na conta via dispatchRequestProtocolNotifications', async () => {
        const { vi } = await import('vitest');
        const { dispatchRequestProtocolNotifications } = await import('../src/lib/protocol-notify');

        const fetchCalls: Array<{ url: string; body: any }> = [];
        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
            const url = String(input);
            const body = init?.body ? JSON.parse(String(init.body)) : {};
            fetchCalls.push({ url, body });
            if (url.includes('api.resend.com')) {
                return new Response(JSON.stringify({ id: 'em_proto_1' }), { status: 200 });
            }
            if (url.includes('graph.facebook.com')) {
                return new Response(JSON.stringify({ messages: [{ id: 'wamid.proto.1' }] }), { status: 200 });
            }
            return new Response('{}', { status: 200 });
        });

        try {
            const mockEnv: any = {
                APP_URL: 'https://gundjatech.com',
                EMAIL_FROM: 'GundjaTech <contato@gundjatech.com>',
                RESEND_API_KEY: 're_test_key_123',
                WHATSAPP_ACCESS_TOKEN: 'wa_test_token_123',
                WHATSAPP_PHONE_NUMBER_ID: '1234567890',
                WHATSAPP_API_VERSION: 'v21.0',
                DB: {
                    prepare(sql: string) {
                        const q = sql.toLowerCase();
                        return {
                            bind(..._args: any[]) {
                                return {
                                    first: async () => {
                                        if (q.includes('from users where id =')) {
                                            return {
                                                id: 77,
                                                email: 'casimirogundja@outlook.com',
                                                phone: '+244 935 229 296'
                                            };
                                        }
                                        return null;
                                    },
                                    all: async () => ({ results: [] })
                                };
                            },
                            first: async () => null,
                            all: async () => ({ results: [] })
                        };
                    }
                }
            };

            const res = await dispatchRequestProtocolNotifications(mockEnv, {
                userId: 77,
                name: 'Casimiro Gundja',
                email: 'casimirogundja@outlook.com',
                phone: null, // Mesmo sem informar no form, puxa o WhatsApp cadastrado na conta
                protocol: 'GNDJ-20270101-GXCR',
                serviceTitle: 'Implementação & Ativação Negomil ERP'
            });

            expect(res.emailSent).toBe(true);
            expect(res.whatsappSent).toBe(true);
            expect(res.emails).toEqual(['casimirogundja@outlook.com']);
            expect(res.phones).toEqual(['244935229296']);

            const emailCall = fetchCalls.find((c) => c.url.includes('api.resend.com'));
            const waCall = fetchCalls.find((c) => c.url.includes('graph.facebook.com'));
            expect(emailCall).toBeDefined();
            expect(emailCall?.body?.to).toContain('casimirogundja@outlook.com');
            expect(String(emailCall?.body?.subject || '')).toContain('GNDJ-20270101-GXCR');

            expect(waCall).toBeDefined();
            expect(waCall?.body?.to).toBe('244935229296');
            expect(String(waCall?.body?.text?.body || '')).toContain('GNDJ-20270101-GXCR');
            expect(String(waCall?.body?.text?.body || '')).toContain('Implementação & Ativação Negomil ERP');
            expect(String(waCall?.body?.text?.body || '')).toContain('/acompanhar-solicitacao?protocol=GNDJ-20270101-GXCR');
        } finally {
            fetchSpy.mockRestore();
        }
    });
});
