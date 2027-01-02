import { Hono } from 'hono';
import { Env, AppVariables } from '../types/env';
import { renderPublicBladePage, renderPublicLayoutShell } from '../views/public-blade-templates';
import { getRequestBody } from '../lib/request';
import { validateUploadMagicBytes } from '../lib/storage';
import { sendNewLeadStaffNotification } from '../lib/email';
import { dispatchRequestProtocolNotifications, formatDeliveryTimelineNote } from '../lib/protocol-notify';
import { hmacSign } from '../lib/crypto';
import { recordRequestTimeline } from '../lib/timeline';
import { rateLimit } from '../middleware/security';
import { getSocialFeed, renderSocialFeedCardsHtml, renderSocialCarouselControlsHtml } from '../services/social-feed';
import {
    getActivePublicServices,
    renderServicesCatalogSectionHtml
} from '../lib/public-services';
import { renderFacebookServiceRequestHtml, type ServiceOption } from '../views/facebook-service-request';
import { renderNegomilErpPageHtml } from '../views/negomil-erp';
import { renderContactPageHtml } from '../views/contact';
import { isNegomilErpContext, loadAngolaErpSettings } from '../lib/erp';

export const publicRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const DEFAULT_FACEBOOK_SERVICES: ServiceOption[] = [
    {
        id: null,
        name: 'Implementação & Ativação Negomil ERP',
        slug: 'negomil-erp',
        category: 'erp',
        summary: 'Instalação, ativação de 9 módulos, faturação eletrónica AGT (V7.1), formação e suporte técnico.'
    },
    {
        id: null,
        name: 'Site Institucional Corporativo',
        slug: 'site-institucional-premium',
        category: 'sites',
        summary: 'Sites sob medida rápidos, modernos e otimizados para o Google.'
    },
    {
        id: null,
        name: 'Loja Virtual & E-commerce',
        slug: 'loja-virtual-alta-conversao',
        category: 'ecommerce',
        summary: 'E-commerce completo com catálogo, pagamentos e checkout ágil.'
    },
    {
        id: null,
        name: 'Landing Page de Alta Conversão',
        slug: 'landing-page-alta-performance',
        category: 'landing',
        summary: 'Páginas desenhadas para transformar cliques do Facebook em clientes.'
    },
    {
        id: null,
        name: 'Sistemas Web & Portais Sob Medida',
        slug: 'sistemas-web-portais-sob-medida',
        category: 'software',
        summary: 'Portais, painéis administrativos e integrações empresariais em nuvem.'
    },
    {
        id: null,
        name: 'Tráfego Pago • Meta & Google Ads',
        slug: 'gestao-trafego-meta-ads',
        category: 'marketing',
        summary: 'Campanhas no Facebook, Instagram e Google focadas em vendas.'
    },
    {
        id: null,
        name: 'Domínios & Cibersegurança',
        slug: 'gestao-e-registro-de-dominios',
        category: 'infra',
        summary: 'Registro de domínio, SSL, blindagem DNS e operação contínua.'
    }
];

const URGENCY_LABELS: Record<string, string> = {
    urgente: 'Urgente (esta semana)',
    '30_dias': 'Em até 30 dias',
    '1_3_meses': 'Em 1 a 3 meses',
    pesquisando: 'Só cotando valores'
};

function generateProtocolCode(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    let suffix = '';
    for (let i = 0; i < bytes.length; i++) {
        suffix += alphabet[bytes[i] % alphabet.length];
    }
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `GNDJ-${dateStr}-${suffix}`;
}

function sanitizePipeSegment(value: string): string {
    return value.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
}

function formatWhatsAppDisplay(digits: string): string {
    if (digits.startsWith('55') && digits.length === 13) {
        return `(${digits.slice(2, 4)}) ${digits.slice(4, 9)}-${digits.slice(9)}`;
    }
    if (digits.startsWith('55') && digits.length === 12) {
        return `(${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8)}`;
    }
    return `+${digits}`;
}

async function loadFacebookLpContext(env?: Env): Promise<{
    services: ServiceOption[];
    whatsappDigits: string;
    whatsappDisplay: string;
    companyEmail: string;
}> {
    let services: ServiceOption[] = [];
    let whatsappDigits = '5519953248420';
    let companyEmail = 'contato@gundjatech.com';

    if (env?.DB) {
        try {
            const srvRes = await env.DB.prepare(
                `SELECT id, COALESCE(name, title) AS name, slug, category, COALESCE(short_description, summary, '') AS summary
                 FROM services
                 WHERE is_active = 1
                 ORDER BY sort_order ASC, order_position ASC, id ASC`
            ).all<{ id: number; name: string; slug: string; category?: string | null; summary?: string | null }>();
            if (srvRes.results && srvRes.results.length > 0) {
                services = srvRes.results.map((s) => ({
                    id: s.id,
                    name: s.name,
                    slug: s.slug,
                    category: s.category,
                    summary: s.summary
                }));
            }
        } catch {}

        try {
            const settingsRes = await env.DB.prepare(
                `SELECT key, value FROM system_settings WHERE key IN ('company_whatsapp', 'company_email')`
            ).all<{ key: string; value: string }>();
            for (const row of settingsRes.results || []) {
                if (row.key === 'company_whatsapp') {
                    const cleanDigits = String(row.value || '').replace(/\D+/g, '');
                    if (cleanDigits.length >= 10) whatsappDigits = cleanDigits;
                }
                if (row.key === 'company_email' && row.value && row.value.includes('@')) {
                    companyEmail = row.value.trim();
                }
            }
        } catch {}
    }

    if (services.length === 0) {
        services = DEFAULT_FACEBOOK_SERVICES;
    }

    return {
        services,
        whatsappDigits,
        whatsappDisplay: formatWhatsAppDisplay(whatsappDigits),
        companyEmail
    };
}

function escapeHtml(str: unknown): string {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ----------------------------------------------------
// LANDING PAGE DE SOLICITAÇÃO DE SERVIÇO (OTIMIZADA PARA FACEBOOK / META ADS)
// ----------------------------------------------------
const redirectToFacebookLp = (c: any) => {
    const reqUrl = new URL(c.req.url);
    const params = new URLSearchParams(reqUrl.search);
    if (!params.get('utm_source')) {
        params.set('utm_source', 'facebook');
    }
    if (!params.get('origem')) {
        params.set('origem', 'Facebook');
    }
    return c.redirect(`/solicitar-servico?${params.toString()}`, 302);
};

publicRoutes.get('/fb', redirectToFacebookLp);
publicRoutes.get('/facebook', redirectToFacebookLp);

async function hydratePublicAuthUser(
    db: D1Database | undefined,
    sessionUser: any
): Promise<any> {
    if (!sessionUser) return null;
    const hydrated: any = {
        ...sessionUser,
        phone: sessionUser.phone || null,
        company: sessionUser.company || null
    };
    if (!db) return hydrated;

    try {
        if (hydrated.id) {
            const uRow = await db
                .prepare(`SELECT name, email, phone, company FROM users WHERE id = ? LIMIT 1`)
                .bind(hydrated.id)
                .first<{ name?: string | null; email?: string | null; phone?: string | null; company?: string | null }>();
            if (uRow) {
                if (uRow.name) hydrated.name = uRow.name;
                if (uRow.email) hydrated.email = uRow.email;
                if (uRow.phone) hydrated.phone = uRow.phone;
                if (uRow.company) hydrated.company = uRow.company;
            }
        }
        if ((!hydrated.phone || !hydrated.company) && (hydrated.id || hydrated.email)) {
            const cRow = await db
                .prepare(
                    `SELECT phone, company FROM clients
                     WHERE (? IS NOT NULL AND user_id = ?) OR (? IS NOT NULL AND lower(email) = lower(?))
                     ORDER BY id DESC LIMIT 1`
                )
                .bind(hydrated.id || null, hydrated.id || null, hydrated.email || null, hydrated.email || null)
                .first<{ phone?: string | null; company?: string | null }>();
            if (cRow) {
                if (!hydrated.phone && cRow.phone) hydrated.phone = cRow.phone;
                if (!hydrated.company && cRow.company) hydrated.company = cRow.company;
            }
        }
    } catch {}

    return hydrated;
}

publicRoutes.get('/solicitar-servico', async (c) => {
    const user = await hydratePublicAuthUser(c.env?.DB, c.get('user'));
    const ctx = await loadFacebookLpContext(c.env);
    const reqUrl = new URL(c.req.url);
    const appUrl = (c.env?.APP_URL || reqUrl.origin || 'https://gundjatech.com').replace(/\/+$/, '');

    const selectedSlug = (c.req.query('servico') || c.req.query('service') || '').trim() || null;
    const rawModulesParam = (c.req.query('modulos') || c.req.query('modules') || '').trim();
    const selectedErpModules = rawModulesParam
        ? rawModulesParam.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 12)
        : [];
    const serviceIdParam = c.req.query('service_id');
    const parsedServiceId = serviceIdParam ? parseInt(serviceIdParam, 10) : NaN;
    const selectedServiceId = Number.isFinite(parsedServiceId) && parsedServiceId > 0 ? parsedServiceId : null;

    const utmSource = (c.req.query('utm_source') || '').trim().slice(0, 80);
    const utmMedium = (c.req.query('utm_medium') || '').trim().slice(0, 80);
    const utmCampaign = (c.req.query('utm_campaign') || '').trim().slice(0, 120);
    const utmContent = (c.req.query('utm_content') || '').trim().slice(0, 120);
    const utmTerm = (c.req.query('utm_term') || '').trim().slice(0, 120);
    const fbclid = (c.req.query('fbclid') || '').trim().slice(0, 160);
    const rawOrigem = (c.req.query('origem') || '').trim().slice(0, 60);
    const origem = rawOrigem || (utmSource ? utmSource : 'Facebook');

    const errorMessage = (c.req.query('error') || '').trim() || null;
    const enviado = c.req.query('enviado') === '1';
    const waSent = c.req.query('wa') === '1';
    const rawProtocol = (c.req.query('protocol') || '').trim().toUpperCase();

    let submitted: { protocol: string; serviceTitle?: string | null; whatsappSent?: boolean; signupClaimUrl?: string | null } | null = null;
    if (enviado && /^GNDJ-\d{8}-[A-Z0-9]{4}$/.test(rawProtocol)) {
        let serviceTitle: string | null = null;
        if (c.env?.DB) {
            try {
                const found = await c.env.DB.prepare(
                    `SELECT COALESCE(service_title, title) AS service_title
                     FROM service_requests
                     WHERE protocol = ? OR tracking_code = ?
                     LIMIT 1`
                )
                    .bind(rawProtocol, rawProtocol)
                    .first<{ service_title?: string | null }>();
                serviceTitle = found?.service_title || null;
            } catch {}
        }
        let signupClaimUrl: string | null = null;
        if (!user && c.env?.SESSION_SECRET) {
            try {
                const claimSig = await hmacSign(`signup-claim:${rawProtocol}`, c.env.SESSION_SECRET);
                signupClaimUrl = `/cadastro?protocol=${encodeURIComponent(rawProtocol)}&claim=${encodeURIComponent(claimSig)}`;
            } catch {}
        }
        submitted = { protocol: rawProtocol, serviceTitle, whatsappSent: waSent, signupClaimUrl };
    }

    c.header('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return c.html(
        renderFacebookServiceRequestHtml({
            appUrl,
            services: ctx.services,
            selectedSlug,
            selectedServiceId,
            selectedErpModules,
            whatsappDigits: ctx.whatsappDigits,
            whatsappDisplay: ctx.whatsappDisplay,
            companyEmail: ctx.companyEmail,
            user,
            attribution: {
                origem,
                utmSource,
                utmMedium,
                utmCampaign,
                utmContent,
                utmTerm,
                fbclid
            },
            errorMessage,
            submitted
        })
    );
});

publicRoutes.post(
    '/solicitar-servico',
    rateLimit({ keyPrefix: 'public_fb_service_request', maxRequests: 10, windowSeconds: 600 }),
    async (c) => {
        const body = await getRequestBody(c, { all: true });
        const wantsJson = Boolean(c.req.header('accept')?.includes('application/json'));

        // Honeypot silencioso contra bots/spam
        if (body.website_hp) {
            if (wantsJson) {
                return c.json({ ok: true, message: 'Solicitação recebida.' }, 200);
            }
            return c.redirect('/solicitar-servico', 303);
        }

        const contactName = String(body.contact_name || '').trim().slice(0, 120);
        const companyName = String(body.company_name || '').trim().slice(0, 120);
        const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
        const phone = String(body.phone || '').trim().slice(0, 32);
        const phoneDigits = phone.replace(/\D+/g, '');
        const serviceChoice = String(body.service_choice || '').trim().slice(0, 100);
        const serviceNameRaw = String(body.service_name || '').trim().slice(0, 140);
        const customServiceTitle = String(body.custom_service_title || '').trim().slice(0, 140);
        const parsedServiceId = body.service_id ? parseInt(String(body.service_id), 10) : NaN;
        const requestedServiceId = Number.isFinite(parsedServiceId) && parsedServiceId > 0 ? parsedServiceId : null;
        const urgencyKey = String(body.urgency || '30_dias').trim();
        const urgencyLabel = URGENCY_LABELS[urgencyKey] || URGENCY_LABELS['30_dias'];
        const description = String(body.description || '').trim().slice(0, 3000);
        const rawErpModules = body.erp_modules;
        const erpModulesList = Array.isArray(rawErpModules)
            ? rawErpModules.map((m) => String(m || '').trim()).filter(Boolean).slice(0, 12)
            : typeof rawErpModules === 'string' && rawErpModules.trim()
              ? rawErpModules.split(',').map((m) => m.trim()).filter(Boolean).slice(0, 12)
              : [];
        const erpServiceType = String(body.erp_service_type || '').trim().slice(0, 120);
        const erpUsersCount = String(body.erp_users_count || '').trim().slice(0, 40);

        const origemRaw = String(body.origem || 'Facebook').trim().slice(0, 60) || 'Facebook';
        const utmSource = String(body.utm_source || '').trim().slice(0, 80);
        const utmMedium = String(body.utm_medium || '').trim().slice(0, 80);
        const utmCampaign = String(body.utm_campaign || '').trim().slice(0, 120);
        const utmContent = String(body.utm_content || '').trim().slice(0, 120);
        const utmTerm = String(body.utm_term || '').trim().slice(0, 120);
        const fbclid = String(body.fbclid || '').trim().slice(0, 160);

        const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (!contactName || !isValidEmail || phoneDigits.length < 7 || !description) {
            const errText = !isValidEmail
                ? 'Informe um endereço de e-mail válido para receber seu protocolo.'
                : phoneDigits.length < 7
                  ? 'Informe um número de WhatsApp ou telefone válido com DDD/código.'
                  : 'Preencha seu nome, WhatsApp, e-mail e a descrição do que precisa.';
            if (wantsJson) {
                return c.json({ ok: false, error: errText }, 422);
            }
            return c.redirect(`/solicitar-servico?error=${encodeURIComponent(errText)}`, 303);
        }

        const protocol = generateProtocolCode();
        const channelLabel =
            origemRaw.toLowerCase() === 'facebook' || Boolean(fbclid)
                ? 'Facebook (Landing Page)'
                : `${origemRaw} (Landing Page)`;

        let resolvedServiceId: number | null = null;
        let resolvedServiceName =
            serviceChoice === 'outro-servico' && customServiceTitle
                ? customServiceTitle
                : serviceNameRaw || customServiceTitle || 'Solicitação de Serviço Digital';

        const priority = urgencyKey === 'urgente' ? 'high' : 'normal';
        let protocolWhatsAppSent = false;

        try {
            if (c.env?.DB) {
                if (requestedServiceId) {
                    const existingSrv = await c.env.DB.prepare(
                        `SELECT id, COALESCE(name, title) AS name FROM services WHERE id = ? LIMIT 1`
                    )
                        .bind(requestedServiceId)
                        .first<{ id: number; name?: string | null }>();
                    if (existingSrv) {
                        resolvedServiceId = existingSrv.id;
                        if (!serviceNameRaw && existingSrv.name) {
                            resolvedServiceName = existingSrv.name;
                        }
                    }
                } else if (serviceChoice && serviceChoice !== 'outro-servico') {
                    const existingBySlug = await c.env.DB.prepare(
                        `SELECT id, COALESCE(name, title) AS name FROM services WHERE slug = ? LIMIT 1`
                    )
                        .bind(serviceChoice)
                        .first<{ id: number; name?: string | null }>();
                    if (existingBySlug) {
                        resolvedServiceId = existingBySlug.id;
                        if (!serviceNameRaw && existingBySlug.name) {
                            resolvedServiceName = existingBySlug.name;
                        }
                    }
                }

                let client = await c.env.DB.prepare(
                    `SELECT id, phone, company FROM clients WHERE lower(email) = ? LIMIT 1`
                )
                    .bind(email)
                    .first<{ id: number; phone?: string | null; company?: string | null }>();

                let clientId: number;
                if (!client) {
                    const clientRes = await c.env.DB.prepare(
                        `INSERT INTO clients (name, email, phone, company, status, is_active, created_at, updated_at)
                         VALUES (?, ?, ?, ?, 'lead', 1, datetime('now'), datetime('now'))`
                    )
                        .bind(contactName, email, phone, companyName || null)
                        .run();
                    clientId = Number(clientRes.meta.last_row_id);
                } else {
                    clientId = client.id;
                    // Segurança Multi-Tenant: não sobrescreve campos de um cliente já existente via formulário público anônimo
                }

                const requestTitle = companyName
                    ? `${resolvedServiceName} — ${companyName}`
                    : resolvedServiceName;

                const isErpRequest =
                    serviceChoice.toLowerCase().includes('erp') ||
                    serviceChoice.toLowerCase().includes('negomil') ||
                    erpModulesList.length > 0;
                const descSegments = [
                    `Canal: ${sanitizePipeSegment(channelLabel)}`,
                    `Serviço: ${sanitizePipeSegment(resolvedServiceName)}`,
                    erpModulesList.length ? `Módulos ERP: ${sanitizePipeSegment(erpModulesList.join(', '))}` : '',
                    isErpRequest && erpServiceType ? `Modalidade ERP: ${sanitizePipeSegment(erpServiceType)}` : '',
                    isErpRequest && erpUsersCount ? `Postos/Utilizadores: ${sanitizePipeSegment(erpUsersCount)}` : '',
                    `Urgência: ${sanitizePipeSegment(urgencyLabel)}`,
                    utmCampaign ? `Campanha: ${sanitizePipeSegment(utmCampaign)}` : '',
                    `Descrição: ${sanitizePipeSegment(description)}`
                ].filter(Boolean);
                const structuredDescription = descSegments.join(' | ');

                const utmParts = [
                    utmSource ? `utm_source=${utmSource}` : '',
                    utmMedium ? `utm_medium=${utmMedium}` : '',
                    utmCampaign ? `utm_campaign=${utmCampaign}` : '',
                    utmContent ? `utm_content=${utmContent}` : '',
                    utmTerm ? `utm_term=${utmTerm}` : '',
                    fbclid ? `fbclid=${fbclid}` : ''
                ].filter(Boolean);

                const internalNotes = [
                    `Canal: ${channelLabel}`,
                    `Contato: ${contactName}`,
                    `WhatsApp: ${phone}`,
                    companyName ? `Empresa: ${companyName}` : '',
                    `Urgência: ${urgencyLabel}`,
                    utmParts.length > 0 ? `Rastreio: ${utmParts.join('&')}` : ''
                ]
                    .filter(Boolean)
                    .join(' | ');

                const reqRes = await c.env.DB.prepare(
                    `INSERT INTO service_requests (protocol, tracking_code, client_id, service_id, name, company, email, phone, title, service_title, description, briefing, status, priority, internal_notes, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, datetime('now'), datetime('now'))`
                )
                    .bind(
                        protocol,
                        protocol,
                        clientId,
                        resolvedServiceId,
                        contactName,
                        companyName || null,
                        email,
                        phone,
                        requestTitle,
                        requestTitle,
                        structuredDescription,
                        structuredDescription,
                        priority,
                        internalNotes
                    )
                    .run();

                const requestId = Number(reqRes.meta.last_row_id);

                const historyNote = utmCampaign
                    ? `Solicitação recebida via ${channelLabel} (Campanha: ${utmCampaign}).`
                    : `Solicitação recebida via ${channelLabel}.`;

                await recordRequestTimeline(c.env.DB, {
                    serviceRequestId: requestId,
                    userId: null,
                    action: 'created',
                    fromStatus: null,
                    toStatus: 'new',
                    notes: historyNote
                });

                const file = body.attachment;
                if (file instanceof File && file.size > 0 && file.size <= 10 * 1024 * 1024 && c.env?.UPLOADS_BUCKET) {
                    const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase().trim() : '';
                    const allowedPublicExts = new Set([
                        'pdf', 'png', 'jpg', 'jpeg', 'webp', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'txt'
                    ]);
                    if (allowedPublicExts.has(ext)) {
                        const arrayBuffer = await file.arrayBuffer();
                        const magicCheck = validateUploadMagicBytes(arrayBuffer, ext);
                        if (magicCheck.valid) {
                            const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
                            const fileKey = `private/attachments/${protocol}/${Date.now()}_${safeName}`;
                            const safeContentType = magicCheck.detectedContentType || file.type || 'application/octet-stream';
                            await c.env.UPLOADS_BUCKET.put(fileKey, arrayBuffer, {
                                httpMetadata: { contentType: safeContentType }
                            });

                            await c.env.DB.prepare(
                                `INSERT INTO request_attachments (service_request_id, file_name, file_path, file_size, mime_type, created_at, updated_at)
                                 VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
                            )
                                .bind(requestId, safeName, fileKey, file.size, safeContentType)
                                .run();
                        }
                    }
                }

                const angolaCfg = isErpRequest ? await loadAngolaErpSettings(c.env.DB) : null;
                const extraNotifyTo = angolaCfg?.notifyErpLeads && angolaCfg.email ? angolaCfg.email : null;

                const notifyRes = await dispatchRequestProtocolNotifications(c.env, {
                    userId: c.get('user')?.id ?? null,
                    clientId,
                    name: contactName,
                    email,
                    phone,
                    protocol,
                    serviceTitle: requestTitle
                });
                protocolWhatsAppSent = notifyRes.whatsappSent;
                await recordRequestTimeline(c.env.DB, {
                    serviceRequestId: requestId,
                    userId: null,
                    action: 'edited',
                    fromStatus: 'new',
                    toStatus: 'new',
                    notes: formatDeliveryTimelineNote('Disparo automático de protocolo', notifyRes)
                });

                await sendNewLeadStaffNotification(c.env, {
                    name: contactName,
                    email,
                    phone,
                    company: companyName,
                    serviceTitle: `${requestTitle} [${channelLabel}]`,
                    protocol,
                    extraTo: extraNotifyTo
                });
            }
        } catch (err) {
            console.error('Erro ao salvar solicitação via Landing Page Facebook:', err);
        }

        const waQuery = protocolWhatsAppSent ? '&wa=1' : '';
        if (wantsJson) {
            return c.json(
                {
                    ok: true,
                    protocol,
                    service_title: resolvedServiceName,
                    whatsapp_sent: protocolWhatsAppSent,
                    track_url: `/acompanhar-solicitacao?protocol=${protocol}`,
                    confirmation_url: `/solicitar-servico?enviado=1&protocol=${protocol}${waQuery}`,
                    message: 'Solicitação registrada com sucesso!'
                },
                201
            );
        }

        return c.redirect(`/solicitar-servico?enviado=1&protocol=${encodeURIComponent(protocol)}${waQuery}`, 303);
    }
);

// ----------------------------------------------------
// SOLICITAR ORÇAMENTO (Estrutura idêntica a resources/views/public/request-quote.blade.php)
// ----------------------------------------------------
publicRoutes.get('/solicitar-orcamento', async (c) => {
    const user = await hydratePublicAuthUser(c.env?.DB, c.get('user'));
    const serviceIdParam = c.req.query('service_id');
    const selectedServiceId = serviceIdParam ? parseInt(serviceIdParam, 10) : null;
    const errorMsg = c.req.query('error');

    let services: Array<{ id: number; name: string; slug: string; category?: string | null; price_starting_at?: number | null }> = [];
    try {
        if (c.env?.DB) {
            const res = await c.env.DB.prepare(
                `SELECT id, COALESCE(name, title) AS name, slug, category, COALESCE(price_starting_at, base_price, price, 0) AS price_starting_at
                 FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`
            ).all<{ id: number; name: string; slug: string; category?: string | null; price_starting_at?: number | null }>();
            services = res.results || [];
        }
    } catch {}

    if (services.length === 0) {
        services = [
            { id: 1, name: 'Criação de Sites', slug: 'criacao-de-sites', category: 'Sites', price_starting_at: 6500 },
            { id: 2, name: 'Desenvolvimento Sob Medida', slug: 'desenvolvimento-de-sites', category: 'Sistemas', price_starting_at: 9800 },
            { id: 3, name: 'WordPress & WooCommerce', slug: 'criacao-de-sites-wordpress', category: 'Sites', price_starting_at: 4800 },
            { id: 4, name: 'Cibersegurança & DNS', slug: 'ciberseguranca', category: 'Segurança', price_starting_at: 2800 },
            { id: 5, name: 'Operação & Sustentação Contínua', slug: 'operacao-de-sites', category: 'Operação', price_starting_at: 1500 }
        ];
    }

    const optionsHtml = services
        .map((s) => {
            const sel = selectedServiceId === s.id ? 'selected' : '';
            const priceFmt = Number(s.price_starting_at || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            return `<option value="${s.id}" style="color:#000" ${sel}>[${escapeHtml(s.category || 'Geral')}] ${escapeHtml(s.name)} — A partir de R$ ${priceFmt}</option>`;
        })
        .join('\n');

    const errorBanner = errorMsg
        ? `<div class="cheio gt-auto-alert" style="background:rgba(242,46,62,.15);border:1px solid rgba(242,46,62,.4);color:#fff;padding:12px 16px;border-radius:12px;font-size:13px;display:flex;align-items:center;justify-content:space-between;gap:12px">
             <span>${escapeHtml(errorMsg)}</span>
             <button type="button" onclick="this.closest('.gt-auto-alert').remove()" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer">&times;</button>
           </div>`
        : '';

    const contentHtml = `
<section class="hm-contato ct-topo" id="orcamento" aria-labelledby="orcamento-titulo">
  <div class="container hm-contato-grid">
    <div class="hm-contato-txt">
      <p class="ct-kicker">Orçamento &amp; Diagnóstico GundjaTech</p>
      <h1 id="orcamento-titulo">Solicite seu Orçamento — <em>proposta sob medida</em></h1>
      <p>Conte o que você precisa. Nosso sistema gera um protocolo único imediato e um diretor da GundjaTech responde em até 4 horas úteis.</p>

      <ul class="hm-contato-canais">
        <li>
          <a class="ct-whats-destaque" href="https://wa.me/5519953248420">
            <svg><use href="#i-whats"/></svg>
            <span><small>Prefere conversar agora?</small>Chamar no WhatsApp</span>
          </a>
        </li>
        <li>
          <a href="/acompanhar-solicitacao">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <span><small>Já possui protocolo?</small>Acompanhar solicitação</span>
          </a>
        </li>
      </ul>
    </div>

    <form action="/solicitar-orcamento" method="POST" enctype="multipart/form-data" class="form hm-form">
      ${errorBanner}

      <label class="campo">Nome completo*
        <input type="text" name="contact_name" autocomplete="name" value="${escapeHtml(user?.name || '')}" required>
      </label>

      <label class="campo">Empresa
        <input type="text" name="company_name" autocomplete="organization" value="${escapeHtml(user?.company || '')}">
      </label>

      <label class="campo">E-mail corporativo*
        <input type="email" name="email" autocomplete="email" value="${escapeHtml(user?.email || '')}" required>
      </label>

      <label class="campo">Telefone / WhatsApp*
        <input type="tel" name="phone" autocomplete="tel" placeholder="+244 / +55" value="${escapeHtml(user?.phone || '')}" required>
      </label>

      <label class="campo cheio">Serviço desejado*
        <select name="service_id" required style="width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:12px 14px;color:#fff;font:inherit;margin-top:6px">
          <option value="" style="color:#000">Selecione o serviço...</option>
          ${optionsHtml}
        </select>
      </label>

      <label class="campo cheio">Título resumido do projeto*
        <input type="text" name="title" placeholder="Ex.: Criação de site institucional ou loja virtual" required>
      </label>

      <label class="campo">Orçamento estimado (R$)
        <input type="number" step="0.01" name="estimated_budget" placeholder="Ex.: 15000">
      </label>

      <label class="campo">Prazo desejado
        <input type="date" name="desired_deadline">
      </label>

      <label class="campo cheio">Descrição do projeto*
        <textarea name="description" rows="4" placeholder="Conte um pouco sobre os objetivos, funcionalidades e referências do projeto" required></textarea>
      </label>

      <div class="cheio hm-form-acoes">
        <label class="hm-anexo">
          <input type="file" name="attachment" class="js-anexo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/></svg>
          <span class="js-anexo-nome">Anexar briefing (opcional)</span>
        </label>

        <button type="submit" class="btn">Enviar solicitação <svg><use href="#i-seta"/></svg></button>
      </div>

      <p class="cheio hm-lgpd">Seus dados são usados só para responder à sua solicitação (LGPD).</p>
    </form>
  </div>
</section>`;

    return c.html(
        renderPublicLayoutShell({
            title: 'Solicitar Orçamento | GundjaTech',
            url: '/solicitar-orcamento',
            user,
            contentHtml
        })
    );
});

function generateCryptoCode(length: number): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) {
        out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
}

publicRoutes.post('/solicitar-orcamento', rateLimit({ keyPrefix: 'public_quote', maxRequests: 10, windowSeconds: 600 }), async (c) => {
    const body = await getRequestBody(c);
    const contactName = String(body.contact_name || '').trim();
    const companyName = String(body.company_name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const serviceId = body.service_id ? parseInt(String(body.service_id), 10) : null;
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const budget = body.estimated_budget ? parseFloat(String(body.estimated_budget)) : null;
    const deadline = body.desired_deadline ? String(body.desired_deadline) : null;

    if (!contactName || !email || !phone || !title || !description) {
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Preencha todos os campos obrigatórios.' }, 422);
        }
        return c.redirect('/solicitar-orcamento?error=Preencha+todos+os+campos+obrigatórios');
    }

    const randomChars = generateCryptoCode(4);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const protocol = `GNDJ-${dateStr}-${randomChars}`;

    try {
        if (c.env?.DB) {
            let client = await c.env.DB.prepare(
                `SELECT id FROM clients WHERE lower(email) = ?`
            ).bind(email).first<{ id: number }>();

            let clientId: number;
            if (!client) {
                const clientRes = await c.env.DB.prepare(
                    `INSERT INTO clients (name, email, phone, company, status, is_active, created_at, updated_at)
                     VALUES (?, ?, ?, ?, 'lead', 1, datetime('now'), datetime('now'))`
                ).bind(contactName, email, phone, companyName || null).run();
                clientId = Number(clientRes.meta.last_row_id);
            } else {
                clientId = client.id;
            }

            const reqRes = await c.env.DB.prepare(
                `INSERT INTO service_requests (protocol, tracking_code, client_id, service_id, name, company, email, phone, title, service_title, description, estimated_budget, deadline, desired_deadline, status, internal_notes, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, datetime('now'), datetime('now'))`
            ).bind(
                protocol,
                protocol,
                clientId,
                serviceId,
                contactName,
                companyName || null,
                email,
                phone,
                title,
                title,
                description,
                budget,
                deadline,
                deadline,
                `Contato: ${contactName} | Tel: ${phone} | Empresa: ${companyName}`
            ).run();

            const requestId = Number(reqRes.meta.last_row_id);

            await recordRequestTimeline(c.env.DB, {
                serviceRequestId: requestId,
                userId: null,
                action: 'created',
                fromStatus: null,
                toStatus: 'new',
                notes: 'Solicitação registrada através do portal online.'
            });

            const file = body.attachment;
            if (file instanceof File && file.size > 0 && file.size <= 10 * 1024 * 1024 && c.env?.UPLOADS_BUCKET) {
                const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase().trim() : '';
                const allowedPublicExts = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'txt']);
                if (allowedPublicExts.has(ext)) {
                    const arrayBuffer = await file.arrayBuffer();
                    const magicCheck = validateUploadMagicBytes(arrayBuffer, ext);
                    if (magicCheck.valid) {
                        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
                        const fileKey = `private/attachments/${protocol}/${Date.now()}_${safeName}`;
                        const safeContentType = magicCheck.detectedContentType || file.type || 'application/octet-stream';
                        await c.env.UPLOADS_BUCKET.put(fileKey, arrayBuffer, {
                            httpMetadata: { contentType: safeContentType }
                        });

                        await c.env.DB.prepare(
                            `INSERT INTO request_attachments (service_request_id, file_name, file_path, file_size, mime_type, created_at, updated_at)
                             VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
                        ).bind(requestId, safeName, fileKey, file.size, safeContentType).run();
                    }
                }
            }

            const quoteNotify = await dispatchRequestProtocolNotifications(c.env, {
                userId: c.get('user')?.id ?? null,
                clientId,
                name: contactName,
                email,
                phone,
                protocol,
                serviceTitle: title
            });
            await recordRequestTimeline(c.env.DB, {
                serviceRequestId: requestId,
                userId: null,
                action: 'edited',
                fromStatus: 'new',
                toStatus: 'new',
                notes: formatDeliveryTimelineNote('Disparo automático de protocolo', quoteNotify)
            });
            await sendNewLeadStaffNotification(c.env, {
                name: contactName,
                email,
                phone,
                company: companyName,
                serviceTitle: title,
                protocol
            });
        }
    } catch (err) {
        console.error('Erro ao salvar solicitação:', err);
    }

    if (c.req.header('accept')?.includes('application/json')) {
        return c.json({
            ok: true,
            protocol,
            message: 'Solicitação registrada com sucesso!'
        }, 201);
    }

    return c.redirect(`/acompanhar-solicitacao?protocol=${protocol}`);
});

// ----------------------------------------------------
// ACOMPANHAR SOLICITAÇÃO (Estrutura idêntica a resources/views/public/track-request.blade.php)
// ----------------------------------------------------
publicRoutes.get('/acompanhar-solicitacao', rateLimit({ keyPrefix: 'public_track', maxRequests: 15, windowSeconds: 600 }), async (c) => {
    const user = c.get('user');
    const protocol = (c.req.query('protocol') || c.req.query('protocolo'))?.trim().toUpperCase() || null;

    let serviceRequest: {
        id: number;
        title: string;
        service_title?: string | null;
        tracking_code: string;
        protocol?: string | null;
        status: string;
        created_at: string;
    } | null = null;

    let histories: Array<{ status_to: string; created_at: string }> = [];

    if (protocol) {
        try {
            if (c.env?.DB) {
                serviceRequest = await c.env.DB.prepare(
                    `SELECT id, COALESCE(service_title, title) AS title, COALESCE(protocol, tracking_code) AS tracking_code, status, created_at
                     FROM service_requests WHERE tracking_code = ? OR protocol = ?`
                ).bind(protocol, protocol).first();

                if (serviceRequest) {
                    const histRes = await c.env.DB.prepare(
                        `SELECT COALESCE(status_to, new_status) AS status_to, created_at
                         FROM request_status_histories
                         WHERE service_request_id = ? ORDER BY id ASC`
                    ).bind(serviceRequest.id).all<{ status_to: string; created_at: string }>();

                    histories = histRes.results || [];
                }
            }
        } catch {}
    }

    const statusLabels: Record<string, string> = {
        new: 'Nova Solicitação',
        pending: 'Em Análise Inicial',
        analyzing: 'Em Análise Técnica',
        awaiting_info: 'Aguardando Informações',
        waiting_info: 'Aguardando Informações',
        quotation_sent: 'Orçamento Enviado',
        quoted: 'Orçamento Enviado',
        awaiting_approval: 'Aguardando Aprovação',
        approved: 'Aprovada',
        in_progress: 'Em Execução / Projeto',
        completed: 'Concluída com Sucesso',
        cancelled: 'Cancelada'
    };

    let rightColumnHtml = '';
    if (serviceRequest) {
        const histHtml = histories
            .map(
                (h) => `
                <div>
                  <small style="color:#8F9BB7;font-size:11px">${escapeHtml(h.created_at)}</small>
                  <div style="color:#fff;font-weight:700;font-size:14px;margin-top:2px">
                    Status: ${escapeHtml(statusLabels[h.status_to] || h.status_to)}
                  </div>
                </div>`
            )
            .join('');

        rightColumnHtml = `
        <div class="form hm-form" style="display:block">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:18px;border-bottom:1px solid rgba(255,255,255,.12)">
            <div>
              <small style="color:#8F9BB7;font-family:monospace;font-size:12px">Protocolo: ${escapeHtml(serviceRequest.tracking_code)}</small>
              <h2 style="font-size:22px;color:#fff;margin-top:4px">${escapeHtml(serviceRequest.title)}</h2>
              <p style="font-size:13px;color:#A9B1CC;margin-top:4px">
                Aberto em ${escapeHtml(serviceRequest.created_at)}
              </p>
            </div>
            <span style="background:rgba(242,194,48,.22);border:1px solid rgba(242,194,48,.45);color:#fff;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:700">
              ${escapeHtml(statusLabels[serviceRequest.status] || serviceRequest.status)}
            </span>
          </div>
          <div style="margin-top:16px;padding:12px 14px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)">
            <p style="color:#A9B1CC;font-size:12.5px;line-height:1.5;margin:0">
              Por privacidade (LGPD), detalhes do briefing, anexos e valores ficam disponíveis exclusivamente no <a href="/login" style="color:#F2C230;text-decoration:underline">Portal do Cliente</a>.
            </p>
          </div>
          <div style="margin-top:24px">
            <h3 style="color:#fff;font-size:15px;margin-bottom:14px">Histórico de Movimentações</h3>
            <div style="border-left:2px solid rgba(255,255,255,.15);padding-left:18px;display:grid;gap:16px">
              ${histHtml || `<div style="color:#A9B1CC;font-size:13px">Solicitação registrada em ${escapeHtml(serviceRequest.created_at)}.</div>`}
            </div>
          </div>
        </div>`;
    } else if (protocol) {
        rightColumnHtml = `
        <div class="form hm-form" style="display:block;text-align:center;padding:40px 24px">
          <h3 style="color:#fff;font-size:18px">Nenhuma solicitação encontrada</h3>
          <p style="color:#A9B1CC;font-size:14px;margin-top:8px">
            Verifique se o código de protocolo informado (<strong>${escapeHtml(protocol)}</strong>) está correto.
          </p>
        </div>`;
    } else {
        rightColumnHtml = `
        <div class="form hm-form" style="display:block;padding:36px 28px">
          <h3 style="color:#fff;font-size:18px">Precisa de um novo orçamento?</h3>
          <p style="color:#A9B1CC;font-size:14px;margin-top:8px;margin-bottom:20px">
            Envie os detalhes do seu projeto e receba seu protocolo de atendimento na hora.
          </p>
          <a href="/solicitar-orcamento" class="btn">Solicitar orçamento <svg><use href="#i-seta"/></svg></a>
        </div>`;
    }

    const contentHtml = `
<section class="hm-contato ct-topo" id="acompanhar" aria-labelledby="acompanhar-titulo">
  <div class="container hm-contato-grid">
    <div class="hm-contato-txt">
      <p class="ct-kicker">Rastreabilidade GundjaTech</p>
      <h1 id="acompanhar-titulo">Acompanhar Solicitação — <em>protocolo em tempo real</em></h1>
      <p>Informe o número do protocolo gerado na sua solicitação para consultar o status técnico, histórico de etapas e propostas emitidas.</p>

      <form action="/acompanhar-solicitacao" method="GET" class="form hm-form" style="margin-top:24px;padding:24px">
        <label class="campo cheio">Número do protocolo*
          <input type="text" name="protocol" value="${escapeHtml(protocol || '')}" placeholder="Ex: GNDJ-20261121-AB12" required style="font-family:monospace;text-transform:uppercase">
        </label>
        <div class="cheio hm-form-acoes">
          <button type="submit" class="btn">Consultar protocolo <svg><use href="#i-seta"/></svg></button>
        </div>
      </form>
    </div>

    <div>
      ${rightColumnHtml}
    </div>
  </div>
</section>`;

    return c.html(
        renderPublicLayoutShell({
            title: 'Acompanhar Solicitação | GundjaTech',
            url: '/acompanhar-solicitacao',
            user,
            contentHtml
        })
    );
});

// ----------------------------------------------------
// API RÁPIDA DE CAPTAÇÃO DE LEADS & WHATSAPP (Idêntico ao PublicController.php)
// ----------------------------------------------------
publicRoutes.post('/api/lead', rateLimit({ keyPrefix: 'public_lead', maxRequests: 15, windowSeconds: 600 }), async (c) => {
    const body = await getRequestBody(c);

    if (body.sobrenome_hp) {
        return c.json({ ok: true });
    }

    const rawEmail = String(body.email || '').trim().toLowerCase();
    const nome = String(body.nome || '').trim() || (String(body.site || '').trim() ? `Contato · ${String(body.site).trim().slice(0, 80)}` : 'Lead do Site');
    const telefone = String(body.telefone || '').trim();
    const telefoneDigits = telefone.replace(/\D+/g, '');
    const empresa = String(body.empresa || '').trim() || String(body.site || '').trim();
    const site = String(body.site || '').trim();
    const origem = String(body.origem || 'site').trim();
    const campanha = String(body.campanha || '').trim();
    const mensagem = String(body.mensagem || '').trim();
    const pagina = String(body.pagina || '').trim();

    // Aceita email OU telefone válido (necessário para formulários rápidos no Hero de /negomil-erp e /ciberseguranca)
    if (!rawEmail && telefoneDigits.length < 7) {
        return c.json({ error: 'Informe um e-mail ou WhatsApp válido' }, 422);
    }

    const email = rawEmail || `wa-${telefoneDigits}@lead.gundjatech.local`;
    const isErpLead = isNegomilErpContext({ origem, campanha, description: `${mensagem} ${pagina}` });

    const randomChars = generateCryptoCode(4);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const protocol = `GNDJ-${dateStr}-${randomChars}`;

    try {
        if (c.env?.DB) {
            let resolvedServiceId: number | null = null;
            if (isErpLead) {
                try {
                    const erpSrv = await c.env.DB.prepare(
                        `SELECT id FROM services WHERE slug = 'negomil-erp' LIMIT 1`
                    ).first<{ id: number }>();
                    if (erpSrv?.id) resolvedServiceId = erpSrv.id;
                } catch {}
            }

            let client = await c.env.DB.prepare(
                `SELECT id FROM clients WHERE lower(email) = ?`
            ).bind(email).first<{ id: number }>();

            let clientId: number;
            if (!client) {
                const res = await c.env.DB.prepare(
                    `INSERT INTO clients (name, email, phone, company, status, is_active, created_at, updated_at)
                     VALUES (?, ?, ?, ?, 'lead', 1, datetime('now'), datetime('now'))`
                ).bind(nome, email, telefone || null, empresa || null).run();
                clientId = Number(res.meta.last_row_id);
            } else {
                clientId = client.id;
            }

            const detailsParts = [
                isErpLead ? 'Serviço: Negomil ERP & Faturação Eletrónica' : '',
                site ? `${isErpLead ? 'Empresa/Setor' : 'Site'}: ${site}` : '',
                campanha ? `Campanha: ${campanha}` : '',
                mensagem,
                pagina ? `Página: ${pagina}` : ''
            ].filter(Boolean);
            const description = detailsParts.join(' | ') || 'Solicitação de diagnóstico recebida pelo site GundjaTech.';
            const reqTitle = isErpLead
                ? (empresa ? `Negomil ERP — ${empresa}` : `Negomil ERP (${origem})`)
                : `Solicitação Digital (${origem})`;

            const reqRes = await c.env.DB.prepare(
                `INSERT INTO service_requests (protocol, tracking_code, client_id, service_id, name, company, email, phone, title, service_title, description, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', datetime('now'), datetime('now'))`
            ).bind(
                protocol,
                protocol,
                clientId,
                resolvedServiceId,
                nome,
                empresa || null,
                email,
                telefone || null,
                reqTitle,
                reqTitle,
                description
            ).run();

            const requestId = Number(reqRes.meta.last_row_id);

            await recordRequestTimeline(c.env.DB, {
                serviceRequestId: requestId,
                userId: null,
                action: 'created',
                fromStatus: null,
                toStatus: 'new',
                notes: isErpLead
                    ? `Lead Negomil ERP recebido automaticamente via formulário (${origem}).`
                    : `Lead recebido automaticamente via formulário (${origem}).`
            });

            const file = body.arquivo;
            if (file instanceof File && file.size > 0 && file.size <= 10 * 1024 * 1024 && c.env?.UPLOADS_BUCKET) {
                const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase().trim() : '';
                const allowedPublicExts = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'txt']);
                if (allowedPublicExts.has(ext)) {
                    const arrayBuffer = await file.arrayBuffer();
                    const magicCheck = validateUploadMagicBytes(arrayBuffer, ext);
                    if (magicCheck.valid) {
                        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
                        const fileKey = `private/attachments/${protocol}/${Date.now()}_${safeName}`;
                        const safeContentType = magicCheck.detectedContentType || file.type || 'application/octet-stream';
                        await c.env.UPLOADS_BUCKET.put(fileKey, arrayBuffer, {
                            httpMetadata: { contentType: safeContentType }
                        });
                        await c.env.DB.prepare(
                            `INSERT INTO request_attachments (service_request_id, file_name, file_path, file_size, mime_type, created_at, updated_at)
                             VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
                        ).bind(requestId, safeName, fileKey, file.size, safeContentType).run();
                    }
                }
            }

            try {
                const angolaCfg = isErpLead ? await loadAngolaErpSettings(c.env.DB) : null;
                const extraNotifyTo = angolaCfg?.notifyErpLeads && angolaCfg.email ? angolaCfg.email : null;
                await sendNewLeadStaffNotification(c.env, {
                    name: nome,
                    email: rawEmail || 'Não informado (via WhatsApp)',
                    phone: telefone || undefined,
                    company: empresa || undefined,
                    serviceTitle: reqTitle,
                    protocol,
                    extraTo: extraNotifyTo
                });
                const leadNotify = await dispatchRequestProtocolNotifications(c.env, {
                    userId: c.get('user')?.id ?? null,
                    clientId,
                    name: nome,
                    email: rawEmail || null,
                    phone: telefone || null,
                    protocol,
                    serviceTitle: reqTitle
                });
                await recordRequestTimeline(c.env.DB, {
                    serviceRequestId: requestId,
                    userId: null,
                    action: 'edited',
                    fromStatus: 'new',
                    toStatus: 'new',
                    notes: formatDeliveryTimelineNote('Disparo automático de protocolo', leadNotify)
                });
            } catch {}
        }
    } catch {}

    return c.json({
        ok: true,
        protocol,
        track_url: `/acompanhar-solicitacao?protocol=${protocol}`,
        message: 'Lead captado com sucesso!'
    });
});

publicRoutes.post('/api/whatsapp', rateLimit({ keyPrefix: 'public_whatsapp', maxRequests: 15, windowSeconds: 300 }), async (c) => {
    const body = await getRequestBody(c);
    const email = String(body.email || '').trim().toLowerCase();
    const nome = String(body.nome || '').trim() || 'Contato WhatsApp';
    const telefone = String(body.telefone || '').trim();
    const empresa = String(body.empresa || '').trim();
    const site = String(body.site || '').trim();

    const randomChars = generateCryptoCode(4);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const protocol = email ? `WPP-${dateStr}-${randomChars}` : null;

    try {
        if (c.env?.DB && email && protocol) {
            let client = await c.env.DB.prepare(`SELECT id FROM clients WHERE lower(email) = ?`).bind(email).first<{ id: number }>();
            let clientId: number;
            if (!client) {
                const res = await c.env.DB.prepare(
                    `INSERT INTO clients (name, email, phone, company, status, is_active, created_at, updated_at)
                     VALUES (?, ?, ?, ?, 'lead', 1, datetime('now'), datetime('now'))`
                ).bind(nome, email, telefone || null, empresa || null).run();
                clientId = Number(res.meta.last_row_id);
            } else {
                clientId = client.id;
            }

            await c.env.DB.prepare(
                `INSERT INTO service_requests (protocol, tracking_code, client_id, name, company, email, phone, title, service_title, description, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'Contato via WhatsApp do Site', 'Contato via WhatsApp do Site', ?, 'new', datetime('now'), datetime('now'))`
            ).bind(
                protocol,
                protocol,
                clientId,
                nome,
                empresa || null,
                email,
                telefone || null,
                `Qualificação WhatsApp${site ? ` | Site: ${site}` : ''}`
            ).run();
        }
    } catch {}

    return c.json({
        ok: true,
        protocol,
        track_url: protocol ? `/acompanhar-solicitacao?protocol=${protocol}` : null
    });
});

// ----------------------------------------------------
// TODAS AS 19 PÁGINAS PÚBLICAS REAIS DO BLADE (Idênticas ao Render)
// ----------------------------------------------------
publicRoutes.get('/', async (c) => {
    let html = renderPublicBladePage('home', c.get('user'));
    try {
        const feed = await getSocialFeed(c.env);
        const liveCards = renderSocialFeedCardsHtml(feed.items);
        if (liveCards) {
            const controlsHtml = renderSocialCarouselControlsHtml(feed.items.length);
            html = html.replace(
                /<div class="gt-reels-grid">[\s\S]*?<\/div>\s*<!--__GT_REELS_END__-->/,
                `<div class="gt-reels-grid">\n${liveCards}\n    </div>${controlsHtml}<!--__GT_REELS_END__-->`
            );
        }
    } catch { }
    return c.html(html);
});
publicRoutes.get('/sobre', (c) => c.html(renderPublicBladePage('about', c.get('user'))));
publicRoutes.get('/sobre-nos', (c) => c.html(renderPublicBladePage('about', c.get('user'))));
publicRoutes.get('/servicos', async (c) => {
    let html = renderPublicBladePage('services', c.get('user'));
    try {
        const activeServices = await getActivePublicServices(c.env?.DB);
        if (activeServices.length > 0) {
            html = html.replace(
                /<section class="s3-indice js-sem-dock" id="servicos-lista"[\s\S]*?<\/section>/,
                renderServicesCatalogSectionHtml(activeServices)
            );
        }
    } catch { }
    return c.html(html);
});

const sinnapseServiceMap: Record<string, string> = {
    'criacao-de-sites': 'criacao-de-sites',
    'gerenciamento-de-dominios': 'ciberseguranca',
    'ciberseguranca': 'ciberseguranca',
    'gestao-de-trafego-pago': 'operacao',
    'operacao': 'operacao',
    'desenvolvimento-de-sites': 'desenvolvimento-de-sites',
    'criacao-de-sites-wordpress': 'criacao-de-sites-wordpress',
    'criacao-de-sites-alphaville': 'criacao-de-sites-alphaville',
    'quanto-custa-um-site': 'quanto-custa-um-site'
};

const renderNegomilErpHandler = (c: any) => {
    const reqUrl = new URL(c.req.url);
    const appUrl = (c.env?.APP_URL || reqUrl.origin || 'https://gundjatech.com').replace(/\/+$/, '');
    return c.html(renderNegomilErpPageHtml({ appUrl, user: c.get('user') }));
};

publicRoutes.get('/servicos/:slug', (c) => {
    const slug = c.req.param('slug');
    if (slug === 'negomil-erp') {
        return renderNegomilErpHandler(c);
    }
    const viewKey = sinnapseServiceMap[slug] || 'services';
    return c.html(renderPublicBladePage(viewKey, c.get('user')));
});

publicRoutes.get('/portfolio', (c) => c.html(renderPublicBladePage('portfolio', c.get('user'))));
publicRoutes.get('/cases', (c) => c.html(renderPublicBladePage('portfolio', c.get('user'))));

const caseMap: Record<string, string> = {
    'klasse': 'case-klasse',
    'instituto-paraiso-do-saber': 'case-instituto-paraiso-do-saber',
    'cotech-contabilidade': 'case-cotech-contabilidade',
    'laurinita-distribuidora': 'case-laurinita-distribuidora',
    'rachi': 'case-rachi'
};

publicRoutes.get('/cases/:slug', (c) => {
    const slug = c.req.param('slug');
    const viewKey = caseMap[slug];
    if (!viewKey) {
        return c.redirect('/portfolio');
    }
    return c.html(renderPublicBladePage(viewKey, c.get('user')));
});

publicRoutes.get('/portfolio/:slug', (c) => {
    const slug = c.req.param('slug');
    const viewKey = caseMap[slug];
    if (!viewKey) {
        return c.redirect('/portfolio');
    }
    return c.html(renderPublicBladePage(viewKey, c.get('user')));
});

publicRoutes.get('/blog', (c) => c.html(renderPublicBladePage('blog', c.get('user'))));
publicRoutes.get('/blog/:slug', (c) => c.html(renderPublicBladePage('blog-sample', c.get('user'))));

publicRoutes.get('/contato', (c) => {
    const reqUrl = new URL(c.req.url);
    const appUrl = (c.env?.APP_URL || reqUrl.origin || 'https://gundjatech.com').replace(/\/+$/, '');
    const status = (c.req.query('status') || '').trim();
    const rawProto = (c.req.query('protocol') || '').trim().toUpperCase();
    const submittedProtocol =
        status === 'sent' && /^(GT|GNDJ)-[A-Z0-9-]{6,24}$/.test(rawProto) ? rawProto : null;
    const errorMessage = (c.req.query('error') || '').trim() || null;
    return c.html(
        renderContactPageHtml({
            appUrl,
            user: c.get('user'),
            submittedProtocol,
            errorMessage
        })
    );
});

publicRoutes.post('/contato', rateLimit({ keyPrefix: 'public_contact', maxRequests: 10, windowSeconds: 600 }), async (c) => {
    const body = await getRequestBody(c);
    const wantsJson = Boolean(c.req.header('accept')?.includes('application/json'));
    const name = String(body.name || body.nome || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const phone = String(body.phone || body.telefone || '').trim().slice(0, 32);
    const company = String(body.company || body.empresa || '').trim().slice(0, 120);
    const site = String(body.site || '').trim().slice(0, 160);
    const subject = String(body.assunto || body.subject || '').trim().slice(0, 120);
    const message = String(body.message || body.mensagem || '').trim().slice(0, 3000);

    if (!name || !email || !message) {
        if (wantsJson) {
            return c.json({ error: 'Preencha todos os campos obrigatórios.' }, 422);
        }
        return c.redirect('/contato?error=' + encodeURIComponent('Preencha seu nome, e-mail e mensagem.'), 303);
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const trackingCode = `GT-${dateStr}-${generateCryptoCode(8)}`;

    try {
        if (c.env?.DB) {
            const titleText = subject ? `${subject} — ${name}` : `Contato via Site: ${name}`;
            const fullDesc = [
                subject ? `Assunto: ${sanitizePipeSegment(subject)}` : '',
                company ? `Empresa: ${sanitizePipeSegment(company)}` : '',
                site ? `Site: ${sanitizePipeSegment(site)}` : '',
                `Mensagem: ${sanitizePipeSegment(message)}`
            ].filter(Boolean).join(' | ');

            const contactRes = await c.env.DB.prepare(
                `INSERT INTO service_requests (protocol, tracking_code, name, company, email, phone, title, service_title, description, status, internal_notes, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'Origem: Formulário de Contato Web', datetime('now'), datetime('now'))`
            ).bind(
                trackingCode,
                trackingCode,
                name,
                company || null,
                email,
                phone || null,
                titleText,
                titleText,
                fullDesc
            ).run();
            const contactReqId = Number(contactRes?.meta?.last_row_id || 0);
            if (contactReqId > 0) {
                await recordRequestTimeline(c.env.DB, {
                    serviceRequestId: contactReqId,
                    userId: null,
                    action: 'created',
                    fromStatus: null,
                    toStatus: 'new',
                    notes: 'Contato recebido via formulário do site.'
                });
            }
        }
    } catch {}

    if (wantsJson) {
        return c.json({ ok: true, protocol: trackingCode, track_url: `/acompanhar-solicitacao?protocol=${trackingCode}` }, 200);
    }
    return c.redirect(`/contato?status=sent&protocol=${encodeURIComponent(trackingCode)}`, 303);
});

publicRoutes.get('/criacao-de-sites', (c) => c.html(renderPublicBladePage('criacao-de-sites', c.get('user'))));
publicRoutes.get('/criacao-de-sites-alphaville', (c) => c.html(renderPublicBladePage('criacao-de-sites-alphaville', c.get('user'))));
publicRoutes.get('/criacao-de-sites-wordpress', (c) => c.html(renderPublicBladePage('criacao-de-sites-wordpress', c.get('user'))));
publicRoutes.get('/desenvolvimento-de-sites', (c) => c.html(renderPublicBladePage('desenvolvimento-de-sites', c.get('user'))));
publicRoutes.get('/quanto-custa-um-site', (c) => c.html(renderPublicBladePage('quanto-custa-um-site', c.get('user'))));
publicRoutes.get('/ciberseguranca', (c) => c.html(renderPublicBladePage('ciberseguranca', c.get('user'))));
publicRoutes.get('/operacao', (c) => c.html(renderPublicBladePage('operacao', c.get('user'))));

publicRoutes.get('/negomil-erp', renderNegomilErpHandler);
publicRoutes.get('/erp', renderNegomilErpHandler);
publicRoutes.get('/politica-de-privacidade', (c) => c.html(renderPublicBladePage('politica-de-privacidade', c.get('user'))));
publicRoutes.get('/autor-casimiro-gundja', (c) => c.html(renderPublicBladePage('autor-casimiro-gundja', c.get('user'))));

// Redirecionamentos de idioma idênticos a routes/web.php
publicRoutes.get('/pt-pt/:path{.*}?', (c) => c.redirect('/' + (c.req.param('path') || ''), 301));
publicRoutes.get('/en/:path{.*}?', (c) => c.redirect('/' + (c.req.param('path') || ''), 301));

// ----------------------------------------------------
// SITEMAP XML & RSS FEED XML
// ----------------------------------------------------
publicRoutes.get('/sitemap.xml', (c) => {
    const urls = [
        'https://gundjatech.com/',
        'https://gundjatech.com/servicos',
        'https://gundjatech.com/negomil-erp',
        'https://gundjatech.com/portfolio',
        'https://gundjatech.com/sobre',
        'https://gundjatech.com/contato',
        'https://gundjatech.com/solicitar-servico',
        'https://gundjatech.com/blog',
        'https://gundjatech.com/criacao-de-sites',
        'https://gundjatech.com/criacao-de-sites-alphaville',
        'https://gundjatech.com/criacao-de-sites-wordpress',
        'https://gundjatech.com/desenvolvimento-de-sites',
        'https://gundjatech.com/quanto-custa-um-site',
        'https://gundjatech.com/ciberseguranca',
        'https://gundjatech.com/operacao',
        'https://gundjatech.com/cases/klasse',
        'https://gundjatech.com/cases/instituto-paraiso-do-saber',
        'https://gundjatech.com/cases/cotech-contabilidade',
        'https://gundjatech.com/cases/laurinita-distribuidora',
        'https://gundjatech.com/cases/rachi'
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`).join('\n')}
</urlset>`;

    c.header('Content-Type', 'application/xml; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    return c.body(xml);
});

publicRoutes.get('/feed.xml', (c) => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>GundjaTech • Blog de Engenharia Digital</title>
    <link>https://gundjatech.com/blog</link>
    <description>Artigos e novidades sobre desenvolvimento de sites, SEO e segurança.</description>
    <language>pt-BR</language>
  </channel>
</rss>`;

    c.header('Content-Type', 'application/xml; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    return c.body(xml);
});
