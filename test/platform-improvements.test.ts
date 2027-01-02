import { describe, it, expect, vi, afterEach } from 'vitest';
import app from '../src/index';
import { hmacSign } from '../src/lib/crypto';
import { resolveRequestChannel, PROJECT_STAGE_TEMPLATES } from '../src/lib/channels';
import { renderPrintableQuotationHtml } from '../src/lib/quotation-print';
import {
    formatDeliveryTimelineNote,
    dispatchQuotationSentNotifications,
    dispatchStageCompletedNotifications,
    dispatchInvoiceNotifications
} from '../src/lib/protocol-notify';

const TEST_SECRET = 'test_secret_for_platform_improvements_32bytes!';

afterEach(() => {
    vi.restoreAllMocks();
});

async function makeAdminCookie(sessionId = 'sess_admin_1') {
    const sig = await hmacSign(sessionId, TEST_SECRET);
    return `gt_session=${sessionId}.${sig}`;
}

describe('Melhorias da Plataforma GundjaTech (7 entregas)', () => {
    it('classifica corretamente canais de aquisição e fornece templates de etapas', () => {
        expect(resolveRequestChannel({ title: 'Implementação Negomil ERP', protocol: 'GNDJ-20270101-AAA1' }).key).toBe('negomil_erp');
        expect(resolveRequestChannel({ description: 'Canal: Facebook (Landing Page)', protocol: 'GNDJ-20270101-BBB2' }).key).toBe('facebook');
        expect(resolveRequestChannel({ description: 'Abertura direta pelo Portal do Cliente', protocol: 'GNDJ-20270101-CCC3' }).key).toBe('portal');
        expect(resolveRequestChannel({ protocol: 'CHAT-20270101-DDD4' }).key).toBe('inbox_chat');
        expect(resolveRequestChannel({ title: 'Site Institucional', protocol: 'GNDJ-20270101-EEE5' }).key).toBe('site');

        expect(PROJECT_STAGE_TEMPLATES.length).toBeGreaterThanOrEqual(4);
        const erpTpl = PROJECT_STAGE_TEMPLATES.find((t) => t.key === 'negomil_erp');
        expect(erpTpl).toBeDefined();
        expect(erpTpl!.stages.length).toBeGreaterThanOrEqual(4);
    });

    it('gera proposta comercial imprimível A4 (PDF) em BRL e AOA na identidade oficial', () => {
        const htmlAoa = renderPrintableQuotationHtml({
            quotation: {
                id: 42,
                reference_code: 'ORC-2027-042',
                title: 'Implementação Negomil ERP V7.1',
                status: 'sent',
                currency: 'AOA',
                total_amount: 650000,
                discount_amount: 50000,
                final_amount: 600000,
                notes: 'Inclui instalação, ativação FE/9/AGT/2025 e formação da equipa.',
                created_at: '2027-01-01 10:00:00',
                expires_at: '2027-01-15'
            },
            items: [
                { description: 'Licenciamento & Ativação Negomil ERP', quantity: 1, unit_price: 450000, total_price: 450000 },
                { description: 'Formação prática da equipa', quantity: 1, unit_price: 200000, total_price: 200000 }
            ],
            client: {
                name: 'João Baptista',
                company: 'Baptista Comércio Lda',
                email: 'joao@baptista.ao',
                phone: '+244 923 456 789'
            },
            bankSettings: {
                pixKey: '43.209.289/0001-66',
                pixHolder: 'GUNDJATECH',
                pixCity: 'SAO PAULO',
                bankName: 'Nu Pagamentos',
                bankAgency: '0001',
                bankAccount: '16395420-4',
                bankCnpj: '43.209.289/0001-66',
                aoaBankName: 'BAI Angola',
                aoaIban: 'AO06004000001234567890123',
                aoaHolder: 'GundjaTech Angola',
                aoaMulticaixa: '+244 935 229 296'
            },
            appUrl: 'https://gundjatech.com',
            backHref: '/admin/orcamentos/42'
        });

        expect(htmlAoa).toContain('ORC-2027-042');
        expect(htmlAoa).toContain('#05060F');
        expect(htmlAoa).toContain('#E4A318');
        expect(htmlAoa).toContain('AO06004000001234567890123');
        expect(htmlAoa).toContain('BAI Angola');
        expect(htmlAoa).toContain('Negomil ERP V7.1');
        expect(htmlAoa).toContain('window.print()');
        expect(htmlAoa).toContain('600.000,00 Kz');
    });

    it('formata status detalhado de entrega para timeline (E-mail + WhatsApp)', () => {
        const okNote = formatDeliveryTimelineNote('Protocolo', {
            emailSent: true,
            whatsappSent: true,
            emails: ['cliente@empresa.com'],
            phones: ['244935229296']
        });
        expect(okNote).toContain('E-mail ✓');
        expect(okNote).toContain('WhatsApp ✓');

        const partialNote = formatDeliveryTimelineNote('Proposta', {
            emailSent: true,
            whatsappSent: false,
            whatsappError: 'Token ausente',
            emails: ['cliente@empresa.com'],
            phones: ['244935229296']
        });
        expect(partialNote).toContain('E-mail ✓');
        expect(partialNote).toContain('WhatsApp ✗');
        expect(partialNote).toContain('Token ausente');
    });

    it('dispara notificações de ciclo completo (proposta, etapa concluída e fatura/recibo) por E-mail e WhatsApp', async () => {
        const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
            const url = String(input);
            if (url.includes('api.resend.com')) {
                return new Response(JSON.stringify({ id: 'email_123' }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' }
                });
            }
            if (url.includes('graph.facebook.com')) {
                return new Response(JSON.stringify({ messages: [{ id: 'wamid.123' }] }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' }
                });
            }
            return new Response('{}', { status: 200 });
        });

        const mockEnv: any = {
            APP_URL: 'https://gundjatech.com',
            RESEND_API_KEY: 're_test_key',
            MAIL_FROM_ADDRESS: 'contato@gundjatech.com',
            WHATSAPP_ACCESS_TOKEN: 'wa_test_token',
            WHATSAPP_PHONE_NUMBER_ID: '1234567890',
            DB: {
                prepare: () => ({
                    bind: () => ({
                        first: async () => null,
                        all: async () => ({ results: [] }),
                        run: async () => ({ meta: {} })
                    })
                })
            }
        };

        const qRes = await dispatchQuotationSentNotifications(mockEnv, {
            quotationId: 10,
            referenceCode: 'ORC-2027-010',
            title: 'Site Corporativo',
            finalAmount: 4500,
            currency: 'BRL',
            clientName: 'Maria Silva',
            email: 'maria@empresa.com',
            phone: '+55 11 98888-7777'
        });
        expect(qRes.emailSent).toBe(true);
        expect(qRes.whatsappSent).toBe(true);

        const sRes = await dispatchStageCompletedNotifications(mockEnv, {
            projectId: 7,
            projectTitle: 'Implementação Negomil ERP',
            stageTitle: 'Ativação & Faturação Eletrónica',
            progressPercentage: 60,
            clientName: 'Maria Silva',
            email: 'maria@empresa.com',
            phone: '+244 923 456 789'
        });
        expect(sRes.emailSent).toBe(true);
        expect(sRes.whatsappSent).toBe(true);

        const fRes = await dispatchInvoiceNotifications(mockEnv, {
            mode: 'paid',
            transactionId: 99,
            description: 'Parcela única Negomil ERP',
            amount: 500000,
            currency: 'AOA',
            clientName: 'Maria Silva',
            email: 'maria@empresa.com',
            phone: '+244 923 456 789'
        });
        expect(fRes.emailSent).toBe(true);
        expect(fRes.whatsappSent).toBe(true);
        expect(fetchMock).toHaveBeenCalled();
    });

    it('pré-preenche /cadastro apenas quando claim HMAC do protocolo é válido', async () => {
        const protocol = 'GNDJ-20270101-ABCD';
        const validClaim = await hmacSign(`signup-claim:${protocol}`, TEST_SECRET);

        const env: any = {
            SESSION_SECRET: TEST_SECRET,
            APP_URL: 'https://gundjatech.com',
            DB: {
                prepare: (sql: string) => ({
                    bind: (...args: any[]) => ({
                        first: async () => {
                            if (sql.toLowerCase().includes('from service_requests') && args[0] === protocol) {
                                return {
                                    protocol,
                                    name: 'Ana Costa',
                                    email: 'ana@costa.ao',
                                    phone: '+244 912 345 678',
                                    company: 'Costa Distribuidora'
                                };
                            }
                            return null;
                        },
                        all: async () => ({ results: [] }),
                        run: async () => ({ meta: {} })
                    })
                })
            }
        };

        const okRes = await app.request(
            `https://gundjatech.com/cadastro?protocol=${encodeURIComponent(protocol)}&claim=${encodeURIComponent(validClaim)}`,
            undefined,
            env
        );
        expect(okRes.status).toBe(200);
        const okHtml = await okRes.text();
        expect(okHtml).toContain('Ana Costa');
        expect(okHtml).toContain('ana@costa.ao');
        expect(okHtml).toContain('+244 912 345 678');
        expect(okHtml).toContain('Costa Distribuidora');

        const tamperedRes = await app.request(
            `https://gundjatech.com/cadastro?protocol=${encodeURIComponent(protocol)}&claim=assinatura-invalida`,
            undefined,
            env
        );
        expect(tamperedRes.status).toBe(200);
        const tamperedHtml = await tamperedRes.text();
        expect(tamperedHtml).not.toContain('ana@costa.ao');
        expect(tamperedHtml).not.toContain('Costa Distribuidora');
    });

    it('suporta validação AJAX JSON em POST /admin/clientes, reordenação e modelo de etapas de projeto', async () => {
        const cookie = await makeAdminCookie('sess_admin_1');
        const stages: any[] = [
            { id: 10, project_id: 5, title: 'Etapa A', status: 'pending', sort_order: 1 },
            { id: 11, project_id: 5, title: 'Etapa B', status: 'pending', sort_order: 2 }
        ];
        const insertedStages: any[] = [];
        const kvStore = new Map<string, string>([
            [
                'session:sess_admin_1',
                JSON.stringify({
                    userId: 1,
                    email: 'admin@gundjatech.com',
                    name: 'Diretoria GundjaTech',
                    role: 'admin'
                })
            ]
        ]);

        const env: any = {
            SESSION_SECRET: TEST_SECRET,
            APP_URL: 'https://gundjatech.com',
            KV_SESSIONS: {
                get: async (k: string) => kvStore.get(k) ?? null,
                put: async (k: string, v: string) => {
                    kvStore.set(k, v);
                },
                delete: async (k: string) => {
                    kvStore.delete(k);
                }
            },
            DB: {
                prepare: (sql: string) => {
                    const q = sql.toLowerCase();
                    return {
                        bind: (...args: any[]) => ({
                            first: async () => {
                                if (q.includes('from sessions')) {
                                    return {
                                        id: 'sess_admin_1',
                                        user_id: 1,
                                        payload: JSON.stringify({ userId: 1, role: 'admin', email: 'admin@gundjatech.com', name: 'Diretoria GundjaTech' }),
                                        expires_at: new Date(Date.now() + 3600_000).toISOString()
                                    };
                                }
                                if (q.includes('from users where id')) {
                                    return { id: 1, name: 'Diretoria GundjaTech', email: 'admin@gundjatech.com', role: 'admin', is_active: 1 };
                                }
                                if (q.includes('from projects') && q.includes('where id =')) {
                                    return { id: 5, status: 'in_progress', title: 'Projeto Teste' };
                                }
                                if (q.includes('max(sort_order)')) {
                                    return { max_order: stages.length };
                                }
                                return null;
                            },
                            all: async () => {
                                if (q.includes('from project_stages') && q.includes('where project_id =')) {
                                    return { results: [...stages].sort((a, b) => a.sort_order - b.sort_order) };
                                }
                                return { results: [] };
                            },
                            run: async () => {
                                if (q.includes('update project_stages set sort_order =')) {
                                    const [newOrder, stageId] = args;
                                    const target = stages.find((s) => s.id === Number(stageId));
                                    if (target) target.sort_order = Number(newOrder);
                                }
                                if (q.includes('insert into project_stages')) {
                                    insertedStages.push({ project_id: args[0], title: args[1], sort_order: args[3] });
                                }
                                return { meta: { last_row_id: 100 } };
                            }
                        })
                    };
                }
            }
        };

        // 1. AJAX validation on POST /admin/clientes without required fields -> 422 JSON
        const badClientRes = await app.request(
            'https://gundjatech.com/admin/clientes',
            {
                method: 'POST',
                headers: {
                    Cookie: cookie,
                    Origin: 'https://gundjatech.com',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: 'name=&email='
            },
            env
        );
        expect(badClientRes.status).toBe(422);
        const badClientJson: any = await badClientRes.json();
        expect(badClientJson.ok).toBe(false);
        expect(String(badClientJson.error || '')).toContain('obrigatórios');

        // 2. Move Stage B up -> swaps order with Stage A
        const moveRes = await app.request(
            'https://gundjatech.com/admin/projetos/5/etapas/11/mover',
            {
                method: 'POST',
                headers: {
                    Cookie: cookie,
                    Origin: 'https://gundjatech.com',
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: 'direction=up'
            },
            env
        );
        expect(moveRes.status).toBe(302);
        expect(stages.find((s) => s.id === 11)?.sort_order).toBe(1);
        expect(stages.find((s) => s.id === 10)?.sort_order).toBe(2);

        // 3. Apply Negomil ERP stage template
        const tplRes = await app.request(
            'https://gundjatech.com/admin/projetos/5/etapas/modelo',
            {
                method: 'POST',
                headers: {
                    Cookie: cookie,
                    Origin: 'https://gundjatech.com',
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: 'template=negomil_erp'
            },
            env
        );
        expect(tplRes.status).toBe(302);
        expect(insertedStages.length).toBeGreaterThanOrEqual(4);
    });
});
