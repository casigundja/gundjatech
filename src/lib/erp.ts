export type SupportedCurrency = 'BRL' | 'AOA' | 'USD';

export interface AngolaErpSettings {
    whatsappDigits: string;
    whatsappDisplay: string;
    email: string;
    location: string;
    notifyErpLeads: boolean;
    aoaBankName: string;
    aoaIban: string;
    aoaHolder: string;
    aoaMulticaixa: string;
}

export const DEFAULT_ANGOLA_ERP_SETTINGS: AngolaErpSettings = {
    whatsappDigits: '244935229296',
    whatsappDisplay: '+244 935 229 296',
    email: 'josegundja@hotmail.com',
    location: 'Cacuaco / Vidrul — Luanda, Angola',
    notifyErpLeads: true,
    aoaBankName: '',
    aoaIban: '',
    aoaHolder: 'GUNDJATECH',
    aoaMulticaixa: '+244 935 229 296'
};

export const DEFAULT_WEB_PROJECT_STAGES: string[] = [
    '1. Levantamento Técnico & Arquitetura',
    '2. Desenvolvimento & Implementação',
    '3. Testes & Homologação com Cliente',
    '4. Deploy & Entrega Final'
];

export const NEGOMIL_ERP_PROJECT_STAGES: string[] = [
    '1. Consultoria & Levantamento de Módulos ERP',
    '2. Preparação TI, Rede Local & Instalação V7.1',
    '3. Ativação & Faturação Eletrónica (Ref. FE/9/AGT/2025)',
    '4. Formação Prática da Equipa & Testes Reais',
    '5. Go-Live & Apoio Técnico Contínuo'
];

export function normalizeCurrency(raw?: string | null): SupportedCurrency {
    const val = String(raw || '').trim().toUpperCase();
    if (val === 'AOA' || val === 'KZ' || val === 'KWANZA') return 'AOA';
    if (val === 'USD' || val === 'US$') return 'USD';
    return 'BRL';
}

export function formatMoney(amount: unknown, currency?: string | null): string {
    const num = Number(amount || 0);
    const safe = Number.isFinite(num) ? num : 0;
    const cur = normalizeCurrency(currency);
    const formatted = safe.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (cur === 'AOA') return `${formatted} Kz`;
    if (cur === 'USD') return `US$ ${formatted}`;
    return `R$ ${formatted}`;
}

export function getCurrencyLabel(currency?: string | null): string {
    const cur = normalizeCurrency(currency);
    if (cur === 'AOA') return 'Kz (AOA — Kwanza Angolano)';
    if (cur === 'USD') return 'US$ (USD — Dólar)';
    return 'R$ (BRL — Real Brasileiro)';
}

export function isNegomilErpContext(input?: {
    serviceSlug?: string | null;
    serviceCategory?: string | null;
    title?: string | null;
    serviceTitle?: string | null;
    description?: string | null;
    notes?: string | null;
    origem?: string | null;
    campanha?: string | null;
}): boolean {
    if (!input) return false;
    const cat = String(input.serviceCategory || '').trim().toLowerCase();
    if (cat === 'erp') return true;
    const blob = [
        input.serviceSlug,
        input.title,
        input.serviceTitle,
        input.description,
        input.notes,
        input.origem,
        input.campanha
    ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
    return (
        blob.includes('negomil') ||
        /\berp\b/.test(blob) ||
        blob.includes('fe/9/agt/2025') ||
        blob.includes('módulos erp:') ||
        blob.includes('modulos erp:')
    );
}

export function getProjectStagesForContext(isErp: boolean): string[] {
    return isErp ? [...NEGOMIL_ERP_PROJECT_STAGES] : [...DEFAULT_WEB_PROJECT_STAGES];
}

export interface ParsedErpSummary {
    isErp: boolean;
    modules: string[];
    modality: string | null;
    usersCount: string | null;
}

export function parseErpSummaryFromText(text?: string | null, title?: string | null): ParsedErpSummary {
    const raw = String(text || '');
    const isErp = isNegomilErpContext({ title, description: raw });
    let modules: string[] = [];
    let modality: string | null = null;
    let usersCount: string | null = null;

    if (raw) {
        const segments = raw.split('|').map((s) => s.trim()).filter(Boolean);
        for (const seg of segments) {
            const idx = seg.indexOf(':');
            if (idx <= 0) continue;
            const k = seg.slice(0, idx).trim().toLowerCase();
            const v = seg.slice(idx + 1).trim();
            if (!v) continue;
            if (k.includes('módulos erp') || k.includes('modulos erp')) {
                modules = v.split(',').map((m) => m.trim()).filter(Boolean);
            } else if (k.includes('modalidade erp')) {
                modality = v;
            } else if (k.includes('postos') || k.includes('utilizadores')) {
                usersCount = v;
            }
        }
    }

    return { isErp, modules, modality, usersCount };
}

export function formatAngolaPhoneDisplay(digits: string): string {
    const clean = String(digits || '').replace(/\D+/g, '');
    if (clean.startsWith('244') && clean.length === 12) {
        return `+244 ${clean.slice(3, 6)} ${clean.slice(6, 9)} ${clean.slice(9, 12)}`;
    }
    return clean ? `+${clean}` : DEFAULT_ANGOLA_ERP_SETTINGS.whatsappDisplay;
}

export async function loadAngolaErpSettings(db?: D1Database): Promise<AngolaErpSettings> {
    const cfg: AngolaErpSettings = { ...DEFAULT_ANGOLA_ERP_SETTINGS };
    if (!db) return cfg;

    try {
        const res = await db.prepare(
            `SELECT key, value FROM system_settings
             WHERE key IN (
               'angola_whatsapp',
               'angola_email',
               'angola_location',
               'angola_notify_erp_leads',
               'payment_aoa_bank_name',
               'payment_aoa_iban',
               'payment_aoa_holder',
               'payment_aoa_multicaixa'
             )`
        ).all<{ key: string; value: string }>();

        const map: Record<string, string> = {};
        for (const r of res.results || []) {
            if (r.value !== null && r.value !== undefined && String(r.value).trim() !== '') {
                map[r.key] = String(r.value).trim();
            }
        }

        if (map.angola_whatsapp) {
            const digits = map.angola_whatsapp.replace(/\D+/g, '');
            if (digits.length >= 9) {
                cfg.whatsappDigits = digits;
                cfg.whatsappDisplay = formatAngolaPhoneDisplay(digits);
            }
        }
        if (map.angola_email) cfg.email = map.angola_email;
        if (map.angola_location) cfg.location = map.angola_location;
        if (map.angola_notify_erp_leads === '0') cfg.notifyErpLeads = false;
        if (map.payment_aoa_bank_name) cfg.aoaBankName = map.payment_aoa_bank_name;
        if (map.payment_aoa_iban) cfg.aoaIban = map.payment_aoa_iban;
        if (map.payment_aoa_holder) cfg.aoaHolder = map.payment_aoa_holder;
        if (map.payment_aoa_multicaixa) cfg.aoaMulticaixa = map.payment_aoa_multicaixa;
    } catch { }

    return cfg;
}
