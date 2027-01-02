import { isNegomilErpContext } from './erp';

export interface RequestChannelMeta {
    key: 'negomil_erp' | 'facebook' | 'portal' | 'inbox_chat' | 'site';
    label: string;
    badgeClass: string;
}

/**
 * Classifica o canal de origem de uma solicitação com base no protocolo,
 * notas internas e contexto do serviço (para listagem e métricas do Dashboard).
 */
export function resolveRequestChannel(req: {
    protocol?: string | null;
    title?: string | null;
    service_title?: string | null;
    description?: string | null;
    briefing?: string | null;
    internal_notes?: string | null;
    user_id?: number | null;
}): RequestChannelMeta {
    const notes = String(req.internal_notes || '').toLowerCase();
    const desc = String(req.description || req.briefing || '').toLowerCase();
    const proto = String(req.protocol || '').toUpperCase();

    if (proto.startsWith('CHAT-') || proto.startsWith('WA-') || notes.includes('atendimento #') || notes.includes('chat online')) {
        return { key: 'inbox_chat', label: 'Inbox Chat', badgeClass: 'gt-badge-info' };
    }
    if (notes.includes('facebook') || notes.includes('fbclid') || desc.includes('canal: facebook')) {
        return { key: 'facebook', label: 'Facebook', badgeClass: 'gt-badge-info' };
    }
    if (
        isNegomilErpContext({
            title: req.title,
            serviceTitle: req.service_title,
            description: `${req.description || ''} ${req.briefing || ''} ${req.internal_notes || ''}`
        })
    ) {
        return { key: 'negomil_erp', label: 'Negomil ERP', badgeClass: 'gt-badge-warning' };
    }
    if (req.user_id || notes.includes('portal do cliente') || desc.includes('portal do cliente')) {
        return { key: 'portal', label: 'Portal', badgeClass: 'gt-badge-success' };
    }
    return { key: 'site', label: 'Site', badgeClass: 'gt-badge-neutral' };
}

export interface StageTemplatePreset {
    key: string;
    label: string;
    stages: Array<{ title: string; description: string }>;
}

export const PROJECT_STAGE_TEMPLATES: StageTemplatePreset[] = [
    {
        key: 'negomil_erp',
        label: 'Negomil ERP V7.1 (5 etapas)',
        stages: [
            { title: '1. Consultoria & Levantamento de Módulos ERP', description: 'Mapeamento dos setores, utilizadores e fluxos comerciais/fiscais.' },
            { title: '2. Preparação TI, Rede Local & Instalação V7.1', description: 'Preparação dos postos/servidor, instalação do Negomil ERP V7.1 e backup.' },
            { title: '3. Ativação & Faturação Eletrónica (Ref. FE/9/AGT/2025)', description: 'Parametrização fiscal, séries de faturas e configuração dos módulos contratados.' },
            { title: '4. Formação Prática da Equipa & Testes Reais', description: 'Capacitação operacional por área e emissão de documentos de teste.' },
            { title: '5. Go-Live & Início do Apoio Técnico Contínuo', description: 'Entrada oficial em produção e acompanhamento pós-implantação.' }
        ]
    },
    {
        key: 'site_institucional',
        label: 'Site Institucional (4 etapas)',
        stages: [
            { title: '1. Briefing, Arquitetura & Protótipo UI/UX', description: 'Mapa de páginas, copy estratégica e aprovação do layout visual.' },
            { title: '2. Desenvolvimento Responsivo & Integrações', description: 'Implementação desktop/mobile, formulários, WhatsApp e painel.' },
            { title: '3. SEO Técnico, Performance & Blindagem', description: 'Core Web Vitals, metadados, SSL, DNS e testes cross-browser.' },
            { title: '4. Publicação Oficial & Entrega', description: 'Deploy em produção, treinamento rápido e entrega das credenciais.' }
        ]
    },
    {
        key: 'ecommerce',
        label: 'Loja Virtual / E-commerce (5 etapas)',
        stages: [
            { title: '1. Arquitetura de Catálogo & Design UX', description: 'Estrutura de categorias, filtros e layout focado em conversão.' },
            { title: '2. Desenvolvimento & Cadastro Inicial de Produtos', description: 'Implementação da loja, variações e páginas de produto.' },
            { title: '3. Integração de Pagamentos & Frete', description: 'Checkout, PIX/cartão/IBAN, cálculos de entrega e e-mails transacionais.' },
            { title: '4. Testes de Compra End-to-End & Segurança', description: 'Simulação completa de pedidos, SSL e performance mobile.' },
            { title: '5. Lançamento & Treinamento de Gestão', description: 'Publicação no domínio oficial e capacitação para gerir pedidos.' }
        ]
    },
    {
        key: 'trafego_pago',
        label: 'Tráfego Pago & Performance (4 etapas)',
        stages: [
            { title: '1. Auditoria de Contas, Pixel & Rastreamento', description: 'Configuração de Meta Pixel, Google Tag, eventos de conversão e UTMs.' },
            { title: '2. Estratégia de Públicos & Criativos', description: 'Definição de oferta, segmentação e produção dos anúncios.' },
            { title: '3. Ativação de Campanhas & Otimização Inicial', description: 'Subida das campanhas, testes A/B e ajuste de lances/palavras negativas.' },
            { title: '4. Relatório Executivo & Escala', description: 'Análise de CPL/ROI e plano de escala para o próximo ciclo.' }
        ]
    }
];
