import { Env } from '../types/env';
import { formatMoney, normalizeCurrency } from './erp';

export interface EmailOptions {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
    from?: string;
    replyTo?: string;
}

export interface EmailResult {
    id: string;
    success: boolean;
    mocked?: boolean;
    error?: string;
}

/**
 * Escapa caracteres HTML para evitar quebra de layout ou HTML injection nos e-mails
 */
export function escapeEmailHtml(value?: string | number | null): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Cria o invólucro HTML padrão de e-mail institucional GundjaTech
 * Alinhado à identidade oficial GundjaTech:
 * Preto Profundo (#05060F), Dourado Ouro (#E4A318), Bronze (#5C3D04), Branco Puro (#FFFFFF) e Cinza Neutro (#F6F7FB)
 */
function sanitizeActionUrl(url?: string | null): string {
    const raw = String(url || '').trim();
    if (!raw) return 'https://gundjatech.com';
    try {
        const parsed = new URL(raw);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.toString();
        }
    } catch {}
    return 'https://gundjatech.com';
}

export function renderEmailTemplate(title: string, bodyContent: string, actionButton?: { text: string; url: string }): string {
    const safeTitle = escapeEmailHtml(title);
    const safeBtnText = actionButton ? escapeEmailHtml(actionButton.text) : '';
    const safeBtnUrl = actionButton ? escapeEmailHtml(sanitizeActionUrl(actionButton.url)) : '';
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitle}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #05060F; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0B1020;">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #05060F; padding: 30px 10px;">
        <tr>
            <td align="center">
                <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 14px 36px rgba(0,0,0,0.45); border: 1px solid rgba(228,163,24,0.22);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #05060F; background-image: linear-gradient(135deg, #05060F 0%, #1C1304 100%); padding: 32px 40px; text-align: center; border-bottom: 3px solid #E4A318;">
                            <div style="font-size: 26px; font-weight: 800; color: #FFFFFF; letter-spacing: -0.5px;">
                                Gundja<span style="color: #E4A318;">Tech</span>
                            </div>
                            <div style="font-size: 11px; text-transform: uppercase; color: #C9CCE0; letter-spacing: 2px; margin-top: 5px; font-weight: 600;">
                                Arquitetura Digital &amp; Alta Performance
                            </div>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 38px 36px 30px 36px; line-height: 1.65; font-size: 15px; color: #0B1020;">
                            <h1 style="font-size: 20px; font-weight: 800; color: #05060F; margin: 0 0 16px 0; line-height: 1.3;">
                                ${safeTitle}
                            </h1>
                            <div style="color: #262C3F; font-size: 14.5px;">
                                ${bodyContent}
                            </div>

                            ${actionButton ? `
                            <div style="margin: 30px 0 16px 0; text-align: center;">
                                <a href="${safeBtnUrl}" target="_blank" style="display: inline-block; background-color: #E4A318; color: #05060F; font-weight: 800; font-size: 14px; text-decoration: none; padding: 14px 28px; border-radius: 10px; box-shadow: 0 6px 18px rgba(228, 163, 24, 0.32);">
                                    ${safeBtnText} &rarr;
                                </a>
                            </div>
                            ` : ''}
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #F6F7FB; padding: 24px 36px; text-align: center; border-top: 1px solid #E4E8F2; font-size: 12px; color: #5A6175;">
                            <div style="font-weight: 800; color: #05060F; margin-bottom: 4px;">GundjaTech Engenharia Digital &amp; Tecnologia</div>
                            <div>Angola &amp; Brasil &bull; Engenharia Digital, Negomil ERP &amp; Operação Contínua</div>
                            <div style="margin-top: 8px; font-size: 11px; color: #5A6175;">
                                Mensagem automática gerada pela plataforma GundjaTech. Em caso de dúvidas, responda diretamente a este e-mail.
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

/**
 * Envia e-mail transacional via API HTTP do Resend
 * Se a API Key não estiver configurada (desenvolvimento / testes), simula o envio com sucesso
 */
export async function sendEmail(env: Env, options: EmailOptions): Promise<EmailResult> {
    const fromAddress = options.from || env.EMAIL_FROM || 'GundjaTech <contato@gundjatech.com>';
    const toList = Array.isArray(options.to) ? options.to : [options.to];

    // Se não houver chave do Resend configurada: em produção falha explícita; em dev/test realiza fallback mock
    if (!env.RESEND_API_KEY) {
        const envName = String(env.APP_ENV || env.ENVIRONMENT || '').toLowerCase();
        if (envName === 'production') {
            console.error('[Email] RESEND_API_KEY não configurada em produção — envio abortado para:', toList);
            return {
                id: '',
                success: false,
                error: 'RESEND_API_KEY não configurada em produção.'
            };
        }
        return {
            id: `mock_email_${Date.now()}`,
            success: true,
            mocked: true
        };
    }

    const safeSubject = String(options.subject || 'Notificação GundjaTech').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
    const plainFallback = options.text || options.html
        .replace(/<head[\s\S]*?<\/head>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${env.RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: fromAddress,
                to: toList,
                subject: safeSubject,
                html: options.html,
                text: plainFallback,
                reply_to: options.replyTo
            }),
            signal: AbortSignal.timeout(8000)
        });

        if (!response.ok) {
            const errBody = await response.text();
            console.error('Falha na API Resend:', errBody);
            return {
                id: '',
                success: false,
                error: `Erro Resend (${response.status}): ${errBody}`
            };
        }

        const data = await response.json() as { id: string };
        return {
            id: data.id,
            success: true
        };
    } catch (err: any) {
        console.error('Erro de conexão ao enviar e-mail:', err);
        return {
            id: '',
            success: false,
            error: err.message || 'Erro desconhecido ao despachar e-mail'
        };
    }
}

/**
 * E-mail de Recuperação de Senha
 */
export async function sendPasswordResetEmail(env: Env, to: string, name: string, token: string): Promise<EmailResult> {
    const baseUrl = env.APP_URL || 'http://localhost';
    const resetUrl = `${baseUrl}/redefinir-senha/${encodeURIComponent(token)}?email=${encodeURIComponent(to)}`;

    const html = renderEmailTemplate(
        'Recuperação de Senha de Acesso',
        `
        <p>Olá, <strong>${escapeEmailHtml(name)}</strong>,</p>
        <p>Recebemos uma solicitação para redefinir a sua senha de acesso ao portal e aos painéis da <strong>GundjaTech</strong>.</p>
        <p>Para criar uma nova credencial com segurança, clique no botão abaixo. Este link expira em 60 minutos por medidas de proteção:</p>
        `,
        {
            text: 'Redefinir Minha Senha',
            url: resetUrl
        }
    );

    return await sendEmail(env, {
        to,
        subject: 'Recuperação de Senha • GundjaTech',
        html
    });
}

/**
 * Convite de Primeiro Acesso / Ativação do Portal do Cliente (Link Único Seguro)
 */
export async function sendPortalInviteEmail(
    env: Env,
    to: string,
    name: string,
    activateUrl: string
): Promise<EmailResult> {
    const html = renderEmailTemplate(
        'Seu acesso ao Portal do Cliente está pronto!',
        `
        <p>Olá, <strong>${escapeEmailHtml(name)}</strong>,</p>
        <p>Ativamos o seu acesso exclusivo ao <strong>Portal do Cliente GundjaTech</strong>. Por lá você poderá acompanhar solicitações em tempo real, aprovar orçamentos, visualizar o progresso de projetos e falar diretamente com nossa equipe.</p>
        <div style="background-color: #FDF4DA; border-radius: 10px; padding: 14px 18px; margin: 20px 0; border: 1px solid #F0D993; border-left: 4px solid #E4A318;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em; color: #5C3D04;">E-mail de Acesso</div>
            <div style="font-size: 15px; font-weight: 800; color: #05060F; margin-top: 3px;">${escapeEmailHtml(to)}</div>
        </div>
        <p>Por segurança, nenhuma senha trafega em texto aberto. Clique no botão abaixo para criar sua senha pessoal e entrar no portal:</p>
        `,
        {
            text: 'Criar Minha Senha e Acessar',
            url: activateUrl
        }
    );

    return await sendEmail(env, {
        to,
        subject: 'Seu acesso ao Portal do Cliente • GundjaTech',
        html
    });
}

/**
 * Confirmação de Solicitação de Orçamento para o Cliente
 */
export async function sendQuoteConfirmationEmail(
    env: Env,
    to: string,
    name: string,
    protocol: string,
    serviceTitle: string
): Promise<EmailResult> {
    const baseUrl = env.APP_URL || 'http://localhost';
    const trackUrl = `${baseUrl}/acompanhar-solicitacao?protocol=${encodeURIComponent(protocol)}`;

    const html = renderEmailTemplate(
        'Sua solicitação foi recebida com sucesso!',
        `
        <p>Olá, <strong>${escapeEmailHtml(name)}</strong>,</p>
        <p>Recebemos o seu briefing e a solicitação para o projeto <strong>${escapeEmailHtml(serviceTitle)}</strong>.</p>
        <p>Nosso time de engenharia e arquitetura já está analisando o escopo para preparar a proposta técnica mais eficiente e performática.</p>
        <div style="background-color: #FDF4DA; border-radius: 10px; padding: 14px 18px; margin: 20px 0; border: 1px solid #F0D993; border-left: 4px solid #E4A318;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em; color: #5C3D04;">Número do Protocolo</div>
            <div style="font-size: 18px; font-weight: 800; color: #05060F; margin-top: 3px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${escapeEmailHtml(protocol)}</div>
        </div>
        <p>Você pode acompanhar o andamento em tempo real a qualquer momento:</p>
        `,
        {
            text: 'Acompanhar Minha Solicitação',
            url: trackUrl
        }
    );

    return await sendEmail(env, {
        to,
        subject: `[${protocol}] Solicitação Confirmada • GundjaTech`,
        html
    });
}

/**
 * Notificação Interna de Novo Lead / Solicitação para a Equipe Staff
 */
export async function sendNewLeadStaffNotification(
    env: Env,
    lead: {
        name: string;
        email: string;
        phone?: string;
        company?: string;
        serviceTitle?: string;
        protocol?: string;
        extraTo?: string | string[] | null;
    }
): Promise<EmailResult> {
    const baseUrl = env.APP_URL || 'http://localhost';
    const adminUrl = `${baseUrl}/admin/solicitacoes`;

    const html = renderEmailTemplate(
        'Novo Lead / Solicitação Recebida no Site',
        `
        <p>Um novo briefing comercial acaba de ser submetido através do portal GundjaTech:</p>
        <table role="presentation" border="0" cellpadding="6" cellspacing="0" style="width: 100%; font-size: 13px; margin: 16px 0; background-color: #F6F7FB; border: 1px solid #E4E8F2; border-radius: 10px;">
            <tr><td style="font-weight: 700; color: #5C3D04; width: 120px;">Protocolo:</td><td style="color: #05060F; font-weight: 700;">${escapeEmailHtml(lead.protocol || '—')}</td></tr>
            <tr><td style="font-weight: 700; color: #5C3D04;">Nome:</td><td style="color: #0B1020;">${escapeEmailHtml(lead.name)}</td></tr>
            <tr><td style="font-weight: 700; color: #5C3D04;">E-mail:</td><td style="color: #0B1020;">${escapeEmailHtml(lead.email)}</td></tr>
            <tr><td style="font-weight: 700; color: #5C3D04;">Telefone:</td><td style="color: #0B1020;">${escapeEmailHtml(lead.phone || 'Não informado')}</td></tr>
            <tr><td style="font-weight: 700; color: #5C3D04;">Empresa:</td><td style="color: #0B1020;">${escapeEmailHtml(lead.company || '—')}</td></tr>
            <tr><td style="font-weight: 700; color: #5C3D04;">Solução:</td><td style="color: #05060F;"><strong>${escapeEmailHtml(lead.serviceTitle || 'Geral')}</strong></td></tr>
        </table>
        <p>Acesse o painel para revisar o briefing e converter em projeto ou orçamento:</p>
        `,
        {
            text: 'Abrir no Painel Administrativo',
            url: adminUrl
        }
    );

    const primaryTo = env.STAFF_NOTIFY_EMAIL || 'contato@gundjatech.com';
    const extras = Array.isArray(lead.extraTo)
        ? lead.extraTo
        : lead.extraTo
            ? [lead.extraTo]
            : [];
    const recipients = Array.from(
        new Set([primaryTo, ...extras].map((e) => String(e || '').trim().toLowerCase()).filter(Boolean))
    );

    return await sendEmail(env, {
        to: recipients.length === 1 ? recipients[0] : recipients,
        subject: `[LEAD] ${lead.company || lead.name} - ${lead.serviceTitle || 'Nova Solicitação'}`,
        html
    });
}

/**
 * Notificação de Fatura / Cobrança Emitida para o Cliente
 */
export async function sendInvoiceNoticeEmail(
    env: Env,
    to: string,
    clientName: string,
    invoice: {
        description: string;
        amount: number;
        dueDate: string;
        invoiceNumber?: string;
        currency?: string | null;
    }
): Promise<EmailResult> {
    const baseUrl = env.APP_URL || 'http://localhost';
    const financeUrl = `${baseUrl}/portal/financeiro`;
    const cur = normalizeCurrency(invoice.currency);
    const formatCurrency = formatMoney(invoice.amount, cur);
    const payHint =
        cur === 'AOA'
            ? 'Transferência Bancária IBAN Angola ou Multicaixa Express'
            : 'PIX ou Transferência Bancária';

    const html = renderEmailTemplate(
        'Fatura Disponível para Pagamento',
        `
        <p>Olá, <strong>${escapeEmailHtml(clientName)}</strong>,</p>
        <p>Uma nova fatura referente aos serviços digitais contratados foi emitida e está disponível:</p>
        <div style="background-color: #F6F7FB; border: 1px solid #E4E8F2; border-left: 4px solid #E4A318; border-radius: 10px; padding: 18px 20px; margin: 20px 0;">
            <div style="font-size: 13px; color: #5A6175;">${escapeEmailHtml(invoice.description)}</div>
            <div style="font-size: 24px; font-weight: 800; color: #05060F; margin: 8px 0;">${formatCurrency}</div>
            <div style="font-size: 12px; color: #5C3D04; font-weight: 700;">
                Vencimento: ${new Date(invoice.dueDate).toLocaleDateString('pt-BR')}
                ${invoice.invoiceNumber ? ` &bull; NF: #${escapeEmailHtml(invoice.invoiceNumber)}` : ''}
            </div>
        </div>
        <p>Acesse o Portal do Cliente para visualizar as opções de pagamento (${payHint}):</p>
        `,
        {
            text: 'Acessar Fatura no Portal',
            url: financeUrl
        }
    );

    return await sendEmail(env, {
        to,
        subject: `Fatura GundjaTech: ${formatCurrency} - Vencimento ${new Date(invoice.dueDate).toLocaleDateString('pt-BR')}`,
        html
    });
}

/**
 * Notificação de Início de Projeto para o Cliente (quando solicitação/orçamento é convertido em projeto)
 */
export async function sendProjectStartedEmail(
    env: Env,
    to: string,
    clientName: string,
    project: {
        id?: number;
        title: string;
        protocol?: string | null;
    }
): Promise<EmailResult> {
    const baseUrl = env.APP_URL || 'http://localhost';
    const projectUrl = project.id ? `${baseUrl}/portal/projetos/${project.id}` : `${baseUrl}/portal/projetos`;

    const html = renderEmailTemplate(
        'Seu projeto foi iniciado!',
        `
        <p>Olá, <strong>${escapeEmailHtml(clientName)}</strong>,</p>
        <p>Temos o prazer de informar que sua demanda foi aprovada e oficialmente convertida em projeto na <strong>GundjaTech</strong>.</p>
        <div style="background-color: #FDF4DA; border-radius: 10px; padding: 16px 20px; margin: 20px 0; border: 1px solid #F0D993; border-left: 4px solid #E4A318;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em; color: #5C3D04;">Projeto em Andamento</div>
            <div style="font-size: 17px; font-weight: 800; color: #05060F; margin-top: 4px;">${escapeEmailHtml(project.title)}</div>
            ${project.protocol ? `<div style="font-size: 12px; color: #5A6175; margin-top: 4px;">Referência: <strong>${escapeEmailHtml(project.protocol)}</strong></div>` : ''}
        </div>
        <p>Nossa equipe técnica já deu início ao planejamento e execução das etapas. Você pode acompanhar o progresso, cronograma e entregáveis em tempo real pelo seu Portal do Cliente:</p>
        `,
        {
            text: 'Acompanhar Meu Projeto',
            url: projectUrl
        }
    );

    return await sendEmail(env, {
        to,
        subject: `Projeto Iniciado: ${project.title} • GundjaTech`,
        html
    });
}

/**
 * Notificação de Conclusão de Projeto para o Cliente
 */
export async function sendProjectCompletedEmail(
    env: Env,
    to: string,
    clientName: string,
    project: {
        id?: number;
        title: string;
    }
): Promise<EmailResult> {
    const baseUrl = env.APP_URL || 'http://localhost';
    const projectUrl = project.id ? `${baseUrl}/portal/projetos/${project.id}` : `${baseUrl}/portal/projetos`;

    const html = renderEmailTemplate(
        'Seu projeto foi concluído com sucesso!',
        `
        <p>Olá, <strong>${escapeEmailHtml(clientName)}</strong>,</p>
        <p>É com grande satisfação que informamos que todas as etapas do seu projeto foram finalizadas pela equipe da <strong>GundjaTech</strong>:</p>
        <div style="background-color: #FDF4DA; border-radius: 10px; padding: 16px 20px; margin: 20px 0; border: 1px solid #F0D993; border-left: 4px solid #E4A318;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em; color: #5C3D04;">Projeto Concluído • 100%</div>
            <div style="font-size: 17px; font-weight: 800; color: #05060F; margin-top: 4px;">${escapeEmailHtml(project.title)}</div>
        </div>
        <p>Acesse o Portal do Cliente para revisar as entregas, baixar arquivos disponíveis ou falar com nosso time para suporte contínuo e próximos passos:</p>
        `,
        {
            text: 'Acessar Entregas no Portal',
            url: projectUrl
        }
    );

    return await sendEmail(env, {
        to,
        subject: `Projeto Concluído: ${project.title} • GundjaTech`,
        html
    });
}
