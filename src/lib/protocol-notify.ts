import type { Env } from '../types/env';
import { sendQuoteConfirmationEmail } from './email';
import {
    normalizeWhatsAppPhone,
    sameWhatsAppPhone,
    sendProtocolWhatsAppNotification
} from '../services/whatsapp';

export interface ProtocolNotificationParams {
    userId?: number | null;
    name: string;
    email?: string | null;
    phone?: string | null;
    protocol: string;
    serviceTitle: string;
}

export interface ProtocolNotificationResult {
    emailSent: boolean;
    whatsappSent: boolean;
    emails: string[];
    phones: string[];
}

function isValidRealEmail(raw?: string | null): boolean {
    const v = String(raw || '').trim().toLowerCase();
    if (!v || v.endsWith('.local')) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

/**
 * Dispara o protocolo da solicitação para todas as plataformas cadastradas do cliente
 * (E-mail e WhatsApp). Quando o solicitante possui conta cadastrada em `users` ou `clients`,
 * complementa automaticamente com o e-mail e WhatsApp salvos no cadastro (sem duplicar envios).
 */
export async function dispatchRequestProtocolNotifications(
    env: Env,
    params: ProtocolNotificationParams
): Promise<ProtocolNotificationResult> {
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

    addEmail(params.email);
    addPhone(params.phone);

    // Consulta conta cadastrada (users / clients) para garantir envio nos canais salvos no cadastro
    if (env?.DB) {
        try {
            let registeredUser: { id?: number; email?: string | null; phone?: string | null } | null = null;
            if (params.userId && params.userId > 0) {
                registeredUser = await env.DB.prepare(
                    `SELECT id, email, phone FROM users WHERE id = ? LIMIT 1`
                )
                    .bind(params.userId)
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

            const lookupUserId = params.userId || registeredUser?.id || null;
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
        } catch {}
    }

    let emailSent = false;
    for (const targetEmail of emails) {
        try {
            const res = await sendQuoteConfirmationEmail(
                env,
                targetEmail,
                params.name,
                params.protocol,
                params.serviceTitle
            );
            if (res?.success) emailSent = true;
        } catch {}
    }

    let whatsappSent = false;
    for (const targetPhone of phones) {
        try {
            const res = await sendProtocolWhatsAppNotification(env, {
                toPhone: targetPhone,
                name: params.name,
                protocol: params.protocol,
                serviceTitle: params.serviceTitle
            });
            if (res?.ok) whatsappSent = true;
        } catch {}
    }

    return {
        emailSent,
        whatsappSent,
        emails,
        phones
    };
}
