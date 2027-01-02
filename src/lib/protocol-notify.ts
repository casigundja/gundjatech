import type { Env } from '../types/env';
import {
    sendQuoteConfirmationEmail,
    sendInvoiceNoticeEmail,
    sendEmail,
    renderEmailTemplate,
    escapeEmailHtml
} from './email';
import { formatMoney } from './erp';
import {
    normalizeWhatsAppPhone,
    sameWhatsAppPhone,
    sendProtocolWhatsAppNotification,
    sendWhatsAppTextMessage
} from '../services/whatsapp';

export interface ProtocolNotificationParams {
    userId?: number | null;
    clientId?: number | null;
    name: string;
    email?: string | null;
    phone?: string | null;
    protocol: string;
    serviceTitle: string;
}

export interface ChannelDispatchResult {
    emailSent: boolean;
    whatsappSent: boolean;
    emails: string[];
    phones: string[];
    emailError?: string | null;
    whatsappError?: string | null;
}

export type ProtocolNotificationResult = ChannelDispatchResult;

function isValidRealEmail(raw?: string | null): boolean {
    const v = String(raw || '').trim().toLowerCase();
    if (!v || v.endsWith('.local')) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

async function resolveRegisteredChannels(
    env: Env,
    opts: { userId?: number | null; clientId?: number | null; email?: string | null; phone?: string | null }
): Promise<{ emails: string[]; phones: string[] }> {
    const emails: string[] = [];
    const phones: string[] = [];

    const addEmail = (raw?: string | null) => {
        const clean = String(raw || '').trim().toLowerCase();
        if (!isValidRealEmail(clean)) return;
        if (!emails.includes(clean)) emails.push(clean);
    };

    const addPhone = (raw?: string | null) => {
        const digits = normalizeWhatsAppPhone(String(raw || ''));
        if (!digits || digits.length < 8) return;
        if (!phones.some((p) => sameWhatsAppPhone(p, digits))) {
            phones.push(digits);
        }
    };

    addEmail(opts.email);
    addPhone(opts.phone);

    if (env?.DB) {
        try {
            let registeredUser: { id?: number; email?: string | null; phone?: string | null } | null = null;
            if (opts.userId && opts.userId > 0) {
                registeredUser = await env.DB.prepare(
                    `SELECT id, email, phone FROM users WHERE id = ? LIMIT 1`
                )
                    .bind(opts.userId)
                    .first<{ id?: number; email?: string | null; phone?: string | null }>();
            } else if (emails.length > 0) {
                registeredUser = await env.DB.prepare(
                    `SELECT id, email, phone FROM users WHERE lower(email) = lower(?) LIMIT 1`
                )
                    .bind(emails[0])
                    .first<{ id?: number; email?: string | null; phone?: string | null }>();
            }

            if (registeredUser) {
                addEmail(registeredUser.email);
                addPhone(registeredUser.phone);
            }

            if (opts.clientId && opts.clientId > 0) {
                const clientById = await env.DB.prepare(
                    `SELECT user_id, email, phone FROM clients WHERE id = ? LIMIT 1`
                )
                    .bind(opts.clientId)
                    .first<{ user_id?: number | null; email?: string | null; phone?: string | null }>();
                if (clientById) {
                    addEmail(clientById.email);
                    addPhone(clientById.phone);
                    if (clientById.user_id && !registeredUser) {
                        const linkedUser = await env.DB.prepare(
                            `SELECT email, phone FROM users WHERE id = ? LIMIT 1`
                        )
                            .bind(clientById.user_id)
                            .first<{ email?: string | null; phone?: string | null }>();
                        if (linkedUser) {
                            addEmail(linkedUser.email);
                            addPhone(linkedUser.phone);
                        }
                    }
                }
            } else {
                const lookupUserId = opts.userId || registeredUser?.id || null;
                const lookupEmail = emails[0] || null;
                if (lookupUserId || lookupEmail) {
                    const registeredClient = await env.DB.prepare(
                        `SELECT email, phone FROM clients
                         WHERE (? IS NOT NULL AND user_id = ?) OR (? IS NOT NULL AND lower(email) = lower(?))
                         ORDER BY id DESC LIMIT 1`
                    )
                        .bind(lookupUserId, lookupUserId, lookupEmail, lookupEmail)
                        .first<{ email?: string | null; phone?: string | null }>();
                    if (registeredClient) {
                        addEmail(registeredClient.email);
                        addPhone(registeredClient.phone);
                    }
                }
            }
        } catch {}
    }

    return { emails, phones };
}

export function formatDeliveryTimelineNote(prefix: string, res: ChannelDispatchResult): string {
    const emailPart =
        res.emails.length === 0
            ? 'E-mail: não cadastrado'
            : res.emailSent
              ? `E-mail ✓ (${res.emails[0]})`
              : `E-mail ✗ (${res.emailError || 'não configurado'})`;
    const waPart =
        res.phones.length === 0
            ? 'WhatsApp: não cadastrado'
            : res.whatsappSent
              ? `WhatsApp ✓ (+${res.phones[0]})`
              : `WhatsApp ✗ (${res.whatsappError || 'provedor inativo'})`;
    return `${prefix} • ${emailPart} | ${waPart}`;
}

/**
 * 1. Disparo de protocolo na abertura (ou reenvio) de solicitação.
 */
export async function dispatchRequestProtocolNotifications(
    env: Env,
    params: ProtocolNotificationParams
): Promise<ProtocolNotificationResult> {
    const { emails, phones } = await resolveRegisteredChannels(env, params);

    let emailSent = false;
    let emailError: string | null = null;
    for (const targetEmail of emails) {
        try {
            const res = await sendQuoteConfirmationEmail(
                env,
                targetEmail,
                params.name,
                params.protocol,
                params.serviceTitle
            );
            if (res?.success) {
                emailSent = true;
            } else if (res?.error) {
                emailError = res.error;
            }
        } catch (err) {
            emailError = err instanceof Error ? err.message : 'Erro ao enviar e-mail';
        }
    }

    let whatsappSent = false;
    let whatsappError: string | null = null;
    for (const targetPhone of phones) {
        try {
            const res = await sendProtocolWhatsAppNotification(env, {
                toPhone: targetPhone,
                name: params.name,
                protocol: params.protocol,
                serviceTitle: params.serviceTitle
            });
            if (res?.ok) {
                whatsappSent = true;
            } else if (res?.error) {
                whatsappError = res.error;
            }
        } catch (err) {
            whatsappError = err instanceof Error ? err.message : 'Erro ao enviar WhatsApp';
        }
    }

    return { emailSent, whatsappSent, emails, phones, emailError, whatsappError };
}

/**
 * 2. Disparo de Proposta / Orçamento Enviado (E-mail + WhatsApp).
 */
export async function dispatchQuotationSentNotifications(
    env: Env,
    params: {
        quotationId: number;
        referenceCode?: string | null;
        title: string;
        finalAmount: number;
        currency?: string | null;
        expiresAt?: string | null;
        clientId?: number | null;
        clientName: string;
        email?: string | null;
        phone?: string | null;
    }
): Promise<ChannelDispatchResult> {
    const { emails, phones } = await resolveRegisteredChannels(env, {
        clientId: params.clientId,
        email: params.email,
        phone: params.phone
    });
    const appUrl = (env?.APP_URL || 'https://gundjatech.com').replace(/\/+$/, '');
    const portalUrl = `${appUrl}/portal/orcamentos/${params.quotationId}`;
    const ref = params.referenceCode || `#${params.quotationId}`;
    const formattedAmount = formatMoney(params.finalAmount, params.currency || 'BRL');
    const validTxt = params.expiresAt ? String(params.expiresAt).slice(0, 10).split('-').reverse().join('/') : null;

    let emailSent = false;
    let emailError: string | null = null;
    for (const targetEmail of emails) {
        try {
            const html = renderEmailTemplate(
                `Proposta Comercial Disponível • ${ref}`,
                `<p>Olá, <strong>${escapeEmailHtml(params.clientName || 'Cliente')}</strong>!</p>
                 <p>A sua proposta comercial <strong>${escapeEmailHtml(params.title)}</strong> (${escapeEmailHtml(ref)}) já está disponível para revisão e aprovação no Portal do Cliente.</p>
                 <div style="background:#FDF4DA;border:1px solid #F0D993;border-left:4px solid #E4A318;border-radius:10px;padding:16px;margin:16px 0;">
                   <p style="margin:0 0 6px;color:#05060F;"><strong>Investimento:</strong> ${escapeEmailHtml(formattedAmount)}</p>
                   ${validTxt ? `<p style="margin:0;color:#5C3D04;"><strong>Validade:</strong> até ${escapeEmailHtml(validTxt)}</p>` : ''}
                 </div>
                 <p>Acesse o portal para consultar os itens detalhados, imprimir em PDF ou aprovar online com 1 clique.</p>`,
                { text: 'Ver e Aprovar Proposta', url: portalUrl }
            );
            const res = await sendEmail(env, {
                to: targetEmail,
                subject: `Proposta Comercial ${ref} • ${params.title} | GundjaTech`,
                html
            });
            if (res?.success) emailSent = true;
            else if (res?.error) emailError = res.error;
        } catch (err) {
            emailError = err instanceof Error ? err.message : 'Erro ao enviar e-mail da proposta';
        }
    }

    let whatsappSent = false;
    let whatsappError: string | null = null;
    const waMessage = [
        '📄 *Proposta Comercial Disponível — GundjaTech*',
        '',
        `Olá, *${params.clientName || 'Cliente'}*! Sua proposta já está pronta no Portal do Cliente.`,
        '',
        `🔖 *Referência:* ${ref}`,
        `🛠️ *Projeto:* ${params.title}`,
        `💰 *Investimento:* ${formattedAmount}`,
        validTxt ? `📅 *Validade:* até ${validTxt}` : '',
        '',
        '🔗 *Revisar, baixar PDF ou aprovar online:*',
        portalUrl
    ]
        .filter(Boolean)
        .join('\n');

    for (const targetPhone of phones) {
        try {
            const res = await sendWhatsAppTextMessage(env, targetPhone, waMessage, undefined, {
                bypassSyncPause: true
            });
            if (res?.ok) whatsappSent = true;
            else if (res?.error) whatsappError = res.error;
        } catch (err) {
            whatsappError = err instanceof Error ? err.message : 'Erro ao enviar WhatsApp da proposta';
        }
    }

    return { emailSent, whatsappSent, emails, phones, emailError, whatsappError };
}

/**
 * 3. Disparo de Etapa de Projeto Concluída (E-mail + WhatsApp).
 */
export async function dispatchStageCompletedNotifications(
    env: Env,
    params: {
        projectId: number;
        projectTitle: string;
        stageTitle: string;
        completedCount: number;
        totalCount: number;
        progressPercentage: number;
        clientId?: number | null;
        clientName: string;
        email?: string | null;
        phone?: string | null;
    }
): Promise<ChannelDispatchResult> {
    const { emails, phones } = await resolveRegisteredChannels(env, {
        clientId: params.clientId,
        email: params.email,
        phone: params.phone
    });
    const appUrl = (env?.APP_URL || 'https://gundjatech.com').replace(/\/+$/, '');
    const projectUrl = `${appUrl}/portal/projetos/${params.projectId}`;

    let emailSent = false;
    let emailError: string | null = null;
    for (const targetEmail of emails) {
        try {
            const html = renderEmailTemplate(
                `Etapa Concluída • ${params.projectTitle}`,
                `<p>Olá, <strong>${escapeEmailHtml(params.clientName || 'Cliente')}</strong>!</p>
                 <p>Temos uma atualização do seu projeto <strong>${escapeEmailHtml(params.projectTitle)}</strong>:</p>
                 <div style="background:#FDF4DA;border:1px solid #F0D993;border-left:4px solid #E4A318;border-radius:10px;padding:14px 16px;margin:16px 0;">
                   <p style="margin:0 0 6px;color:#05060F;"><strong>✓ Etapa concluída:</strong> ${escapeEmailHtml(params.stageTitle)}</p>
                   <p style="margin:0;color:#5C3D04;font-size:13px;">Progresso atual: <strong>${params.progressPercentage}%</strong> (${params.completedCount} de ${params.totalCount} etapas concluídas)</p>
                 </div>`,
                { text: 'Acompanhar Cronograma no Portal', url: projectUrl }
            );
            const res = await sendEmail(env, {
                to: targetEmail,
                subject: `✓ Etapa concluída: ${params.stageTitle} • ${params.projectTitle}`,
                html
            });
            if (res?.success) emailSent = true;
            else if (res?.error) emailError = res.error;
        } catch (err) {
            emailError = err instanceof Error ? err.message : 'Erro ao enviar e-mail de etapa';
        }
    }

    let whatsappSent = false;
    let whatsappError: string | null = null;
    const waMessage = [
        '✅ *Atualização de Projeto — GundjaTech*',
        '',
        `Olá, *${params.clientName || 'Cliente'}*!`,
        `Concluímos uma nova etapa do projeto *${params.projectTitle}*:`,
        '',
        `📌 *Etapa:* ${params.stageTitle}`,
        `📊 *Progresso:* ${params.progressPercentage}% (${params.completedCount}/${params.totalCount} etapas)`,
        '',
        '🔗 *Acompanhe no Portal:*',
        projectUrl
    ].join('\n');

    for (const targetPhone of phones) {
        try {
            const res = await sendWhatsAppTextMessage(env, targetPhone, waMessage, undefined, {
                bypassSyncPause: true
            });
            if (res?.ok) whatsappSent = true;
            else if (res?.error) whatsappError = res.error;
        } catch (err) {
            whatsappError = err instanceof Error ? err.message : 'Erro ao enviar WhatsApp de etapa';
        }
    }

    return { emailSent, whatsappSent, emails, phones, emailError, whatsappError };
}

/**
 * 4. Disparo Financeiro (Nova Fatura ou Pagamento Confirmado + Recibo) por E-mail + WhatsApp.
 */
export async function dispatchInvoiceNotifications(
    env: Env,
    params: {
        mode: 'created' | 'paid';
        transactionId: number;
        description: string;
        amount: number;
        currency?: string | null;
        dueDate?: string | null;
        invoiceNumber?: string | null;
        clientId?: number | null;
        clientName: string;
        email?: string | null;
        phone?: string | null;
    }
): Promise<ChannelDispatchResult> {
    const { emails, phones } = await resolveRegisteredChannels(env, {
        clientId: params.clientId,
        email: params.email,
        phone: params.phone
    });
    const appUrl = (env?.APP_URL || 'https://gundjatech.com').replace(/\/+$/, '');
    const financeUrl =
        params.mode === 'paid'
            ? `${appUrl}/portal/financeiro/${params.transactionId}/recibo`
            : `${appUrl}/portal/financeiro`;
    const formattedAmount = formatMoney(params.amount, params.currency || 'BRL');
    const dueTxt = params.dueDate ? String(params.dueDate).slice(0, 10).split('-').reverse().join('/') : null;

    let emailSent = false;
    let emailError: string | null = null;
    for (const targetEmail of emails) {
        try {
            if (params.mode === 'created') {
                const res = await sendInvoiceNoticeEmail(env, targetEmail, params.clientName, {
                    description: params.description,
                    amount: params.amount,
                    dueDate: params.dueDate || '',
                    invoiceNumber: params.invoiceNumber || undefined,
                    currency: params.currency || 'BRL'
                });
                if (res?.success) emailSent = true;
                else if (res?.error) emailError = res.error;
            } else {
                const html = renderEmailTemplate(
                    'Pagamento Confirmado • Recibo Oficial GundjaTech',
                    `<p>Olá, <strong>${escapeEmailHtml(params.clientName || 'Cliente')}</strong>!</p>
                     <p>Confirmamos o recebimento do pagamento da sua fatura:</p>
                     <div style="background:#FDF4DA;border:1px solid #F0D993;border-left:4px solid #E4A318;border-radius:10px;padding:14px 16px;margin:16px 0;">
                       <p style="margin:0 0 6px;color:#05060F;"><strong>Descrição:</strong> ${escapeEmailHtml(params.description)}</p>
                       <p style="margin:0;color:#5C3D04;"><strong>Valor liquidado:</strong> ${escapeEmailHtml(formattedAmount)}</p>
                     </div>
                     <p>O recibo oficial já está disponível para consulta e impressão no Portal do Cliente.</p>`,
                    { text: 'Emitir Recibo Oficial', url: financeUrl }
                );
                const res = await sendEmail(env, {
                    to: targetEmail,
                    subject: `✓ Pagamento Confirmado (${formattedAmount}) • GundjaTech`,
                    html
                });
                if (res?.success) emailSent = true;
                else if (res?.error) emailError = res.error;
            }
        } catch (err) {
            emailError = err instanceof Error ? err.message : 'Erro ao enviar e-mail financeiro';
        }
    }

    let whatsappSent = false;
    let whatsappError: string | null = null;
    const waMessage =
        params.mode === 'created'
            ? [
                  '💳 *Nova Fatura Disponível — GundjaTech*',
                  '',
                  `Olá, *${params.clientName || 'Cliente'}*!`,
                  `Emitimos uma nova fatura no seu Portal do Cliente:`,
                  '',
                  `📌 *Descrição:* ${params.description}`,
                  `💰 *Valor:* ${formattedAmount}`,
                  dueTxt ? `📅 *Vencimento:* ${dueTxt}` : '',
                  '',
                  '🔗 *Pagar via PIX / IBAN ou enviar comprovante:*',
                  financeUrl
              ]
                  .filter(Boolean)
                  .join('\n')
            : [
                  '✅ *Pagamento Confirmado — GundjaTech*',
                  '',
                  `Olá, *${params.clientName || 'Cliente'}*! Confirmamos o pagamento da sua fatura.`,
                  '',
                  `📌 *Descrição:* ${params.description}`,
                  `💰 *Valor quitado:* ${formattedAmount}`,
                  '',
                  '🧾 *Recibo oficial:*',
                  financeUrl
              ].join('\n');

    for (const targetPhone of phones) {
        try {
            const res = await sendWhatsAppTextMessage(env, targetPhone, waMessage, undefined, {
                bypassSyncPause: true
            });
            if (res?.ok) whatsappSent = true;
            else if (res?.error) whatsappError = res.error;
        } catch (err) {
            whatsappError = err instanceof Error ? err.message : 'Erro ao enviar WhatsApp financeiro';
        }
    }

    return { emailSent, whatsappSent, emails, phones, emailError, whatsappError };
}
