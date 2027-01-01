import { describe, it, expect } from 'vitest';
import app from '../src/index';
import { renderHomeServicesSectionHtml } from '../src/lib/public-services';
import { AutonomousCrmAgent } from '../src/services/ai-crm-agent';
import { NEGOMIL_ERP_MODULES } from '../src/views/negomil-erp';

function createNegomilMockEnv() {
    const insertedClients: any[] = [];
    const insertedRequests: any[] = [];

    const mockServices = [
        {
            id: 20,
            name: 'Implementação & Ativação Negomil ERP',
            slug: 'negomil-erp',
            category: 'erp',
            summary: 'Instalação, configuração, ativação e suporte técnico especializado do Negomil ERP.'
        },
        {
            id: 21,
            name: 'Site Institucional Corporativo',
            slug: 'site-institucional-premium',
            category: 'sites',
            summary: 'Sites sob medida rápidos e modernos.'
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
        insertedRequests
    };
}

describe('Centralização Negomil ERP & Consultoria TI (Fase 1)', () => {
    it('deve renderizar /negomil-erp e seus aliases com os 9 módulos, selo AGT, Sob consulta e contactos de Angola', async () => {
        for (const path of ['/negomil-erp', '/erp', '/servicos/negomil-erp']) {
            const res = await app.request(`https://gundjatech.com${path}`);
            expect(res.status).toBe(200);
            const html = await res.text();

            expect(html).toContain('sinnapse-ciber.css');
            expect(html).toContain('class="pg-ciber"');
            expect(html).toContain('ciber.0a4f78b3e0.js');
            expect(html).toContain('class="hero cs-hero js-hero"');
            expect(html).toContain('class="cs-camadas escuro"');
            expect(html).toContain('class="cs-livre"');
            expect(html).toContain('class="cs-passos"');
            expect(html).toContain('class="cs-quem"');
            expect(html).toContain('erp-combos');
            expect(html).toContain('erp-mod-ic');
            expect(html).toContain('id="gt-erp-mod-wa"');
            expect(html).toContain('Solicite sua proposta <em>Negomil ERP</em>');
            expect(html).not.toContain('O site da sua empresa está <em>seguro</em>?');
            expect(html).not.toContain('Quer saber se o site da sua empresa está seguro?');
            expect(html).toContain('Negomil ERP');
            expect(html).toContain('/img/erp/selo-negomil-agt.jpg');
            expect(html).toContain('FE/9/AGT/2025');
            expect(html).toContain('V7.1');
            expect(html).toContain('Sob consulta');
            expect(html).toContain('+244 935 229 296');
            expect(html).toContain('wa.me/244935229296');
            expect(html).toContain('josegundja@hotmail.com');
            expect(html).toContain('Cacuaco / Vidrul');

            expect(NEGOMIL_ERP_MODULES.length).toBe(9);
            for (const mod of NEGOMIL_ERP_MODULES) {
                expect(html).toContain(mod.title);
            }
        }
    });

    it('deve exibir Negomil ERP & Faturação no menu principal e no sitemap.xml', async () => {
        const homeRes = await app.request('https://gundjatech.com/');
        expect(homeRes.status).toBe(200);
        const homeHtml = await homeRes.text();
        expect(homeHtml).toContain('href="/negomil-erp"');
        expect(homeHtml).toContain('s2-criacao s2-preto s2-erp');
        expect(homeHtml).toContain('href="/servicos/criacao-de-sites"');
        expect(homeHtml).toContain('Negomil ERP');

        const sitemapRes = await app.request('https://gundjatech.com/sitemap.xml');
        expect(sitemapRes.status).toBe(200);
        const sitemapXml = await sitemapRes.text();
        expect(sitemapXml).toContain('https://gundjatech.com/negomil-erp');
    });

    it('deve rotear o card do serviço negomil-erp na home para /negomil-erp e exibir Sob consulta quando base_price = 0', () => {
        const html = renderHomeServicesSectionHtml([
            {
                id: 99,
                name: 'Implementação & Ativação Negomil ERP',
                slug: 'negomil-erp',
                category: 'erp',
                base_price: 0,
                summary: 'Gestão integrada e faturação eletrónica.',
                features: '9 Módulos Setoriais\nSuporte Técnico Especializado'
            }
        ]);

        expect(html).toContain('href="/negomil-erp"');
        expect(html).toContain('Sob consulta');
        expect(html).not.toContain('R$ 0');
    });

    it('deve exibir e pré-marcar os módulos selecionados em GET /solicitar-servico?servico=negomil-erp&modulos=comercial,armazem', async () => {
        const { env } = createNegomilMockEnv();
        const res = await app.request(
            'https://gundjatech.com/solicitar-servico?servico=negomil-erp&origem=Negomil+ERP&modulos=comercial,armazem',
            undefined,
            env
        );
        expect(res.status).toBe(200);
        const html = await res.text();

        expect(html).toContain('id="gt-erp-options-wrap"');
        expect(html).toContain('name="erp_modules"');
        expect(html).toContain('value="Comercial" checked');
        expect(html).toContain('value="Armazém" checked');
        expect(html).not.toContain('value="Hospital" checked');
        expect(html).toContain('name="erp_service_type"');
        expect(html).toContain('name="erp_users_count"');
    });

    it('deve gravar múltiplos módulos ERP, modalidade e utilizadores em POST /solicitar-servico', async () => {
        const { env, insertedRequests } = createNegomilMockEnv();

        const form = new URLSearchParams();
        form.append('contact_name', 'Carlos Manuel');
        form.append('company_name', 'Supermercado Vidrul');
        form.append('email', 'carlos@vidrul.ao');
        form.append('phone', '+244 935 000 111');
        form.append('service_choice', 'negomil-erp');
        form.append('service_id', '20');
        form.append('service_name', 'Implementação & Ativação Negomil ERP');
        form.append('erp_modules', 'Comercial');
        form.append('erp_modules', 'Contabilidade');
        form.append('erp_modules', 'Armazém');
        form.append('erp_service_type', 'Instalação + Ativação + Formação de Equipa');
        form.append('erp_users_count', '6 a 15 utilizadores');
        form.append('urgency', 'urgente');
        form.append('origem', 'Negomil ERP');
        form.append('description', 'Precisamos implementar faturação eletrónica e controlo de stock na loja principal.');

        const res = await app.request(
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

        expect(res.status).toBe(303);
        expect(insertedRequests.length).toBe(1);
        const saved = insertedRequests[0];
        expect(saved.service_id).toBe(20);
        expect(saved.description).toContain('Módulos ERP: Comercial, Contabilidade, Armazém');
        expect(saved.description).toContain('Modalidade ERP: Instalação + Ativação + Formação de Equipa');
        expect(saved.description).toContain('Postos/Utilizadores: 6 a 15 utilizadores');
    });

    it('deve responder sobre Negomil ERP e contacto de Angola no agente de IA (fallback determinístico)', async () => {
        const agent = new AutonomousCrmAgent({} as any);
        const response = await agent.handleIncomingMessage(
            0,
            'Quero saber mais sobre o Negomil ERP e faturação eletrónica AGT para restaurante',
            'Empresa Teste'
        );

        expect(response.is_ai).toBe(true);
        expect(response.message).toContain('Negomil ERP');
        expect(response.message).toContain('FE/9/AGT/2025');
        expect(response.message).toContain('+244 935 229 296');
        expect(response.message).toContain('/negomil-erp');
    });

    it('deve injetar a base oficial do Negomil ERP e o catálogo ativo do D1 no system prompt mesmo com prompt antigo salvo em system_settings', async () => {
        let capturedSystemPrompt = '';
        const mockDb: any = {
            prepare: (sql: string) => ({
                bind: () => ({ all: async () => ({ results: [] }), run: async () => ({ meta: { last_row_id: 1 } }) }),
                all: async () => {
                    if (sql.includes('FROM system_settings')) {
                        return {
                            results: [
                                { key: 'crm_ai_system_prompt', value: 'Prompt antigo que só falava de sites e tráfego pago.' },
                                { key: 'crm_ai_provider', value: 'workers_ai' }
                            ]
                        };
                    }
                    if (sql.includes('FROM services')) {
                        return {
                            results: [
                                {
                                    name: 'Implementação & Ativação Negomil ERP',
                                    slug: 'negomil-erp',
                                    summary: '9 módulos integrados e faturação eletrónica AGT.',
                                    base_price: 0
                                }
                            ]
                        };
                    }
                    return { results: [] };
                }
            })
        };

        const mockAi: any = {
            run: async (_model: string, payload: any) => {
                capturedSystemPrompt = String(payload?.messages?.[0]?.content || '');
                return { response: 'Sim! Implementamos o Negomil ERP V7.1 com 9 módulos sob consulta.' };
            }
        };

        const agent = new AutonomousCrmAgent({ DB: mockDb, AI: mockAi } as any);
        const res = await agent.handleIncomingMessage(0, 'O que é a Negomil?', 'Visitante');

        expect(res.message).toContain('Negomil ERP');
        expect(capturedSystemPrompt).toContain('Prompt antigo que só falava de sites');
        expect(capturedSystemPrompt).toContain('BASE OFICIAL — NEGOMIL ERP');
        expect(capturedSystemPrompt).toContain('FE/9/AGT/2025');
        expect(capturedSystemPrompt).toContain('+244 935 229 296');
        expect(capturedSystemPrompt).toContain('CATÁLOGO OFICIAL ATIVO DA GUNDJATECH');
        expect(capturedSystemPrompt).toContain('Implementação & Ativação Negomil ERP (Sob consulta)');
    });
});
