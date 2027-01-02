import { Hono } from 'hono';
import { Env, AppVariables, UserRole } from '../types/env';
import { requireAuth, requireGuest } from '../middleware/auth';
import {
    rateLimit,
    checkLoginProgressiveLock,
    recordLoginFailure,
    clearLoginFailures
} from '../middleware/security';
import { verifyPassword, hashPassword, validatePasswordPolicy, MAX_PASSWORD_LENGTH } from '../lib/password';
import { createSession, destroySession, destroyAllUserSessions, destroyAllUserSessionsExcept } from '../lib/session';
import { findUserByEmail, createUser, updateUserPassword } from '../lib/users';
import { logActivity, getRequestAuditMeta } from '../lib/audit';
import { generateRandomToken, sha256Hex, timingSafeEqual, hmacVerify } from '../lib/crypto';
import { sendPasswordResetEmail, sendPortalInviteEmail, sendEmail, renderEmailTemplate, escapeEmailHtml } from '../lib/email';
import { renderAuthBladePage } from '../views/auth-blade-templates';

export const authRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

authRoutes.get('/cadastrar', (c) => c.redirect('/cadastro'));
authRoutes.get('/cliente', (c) => c.redirect('/portal'));

// ----------------------------------------------------
// LOGIN (Estrutura idêntica a resources/views/auth/login.blade.php)
// ----------------------------------------------------
authRoutes.get('/login', requireGuest, (c) => {
    return c.html(
        renderAuthBladePage('login', {
            error: c.req.query('error') || null,
            status: c.req.query('status') || null,
            email: c.req.query('email') || null
        })
    );
});

// Hash dummy PBKDF2-SHA256 (100k iterações) para mitigar timing side-channel quando o e-mail não existe
const DUMMY_PBKDF2_HASH = 'pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

authRoutes.post('/login', rateLimit({ keyPrefix: 'auth_login', maxRequests: 15, windowSeconds: 300 }), async (c) => {
    const body = await c.req.parseBody();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const remember = body.remember === '1' || body.remember === 'true' || body.remember === 'on';

    if (!email || !password) {
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Credenciais inválidas', message: 'Preencha todos os campos.' }, 422);
        }
        return c.redirect('/login?error=' + encodeURIComponent('Preencha seu e-mail e senha.'));
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Unauthorized', message: 'As credenciais informadas não correspondem aos nossos registros.' }, 401);
        }
        return c.redirect('/login?error=' + encodeURIComponent('E-mail ou senha incorretos.'));
    }

    const lockState = await checkLoginProgressiveLock(c, email);
    if (lockState.locked) {
        c.header('Retry-After', String(lockState.retryAfterSeconds));
        const lockMsg = `Muitas tentativas de login falhas. Aguarde ${lockState.retryAfterSeconds}s e tente novamente.`;
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Too Many Requests', message: lockMsg }, 429);
        }
        return c.redirect('/login?error=' + encodeURIComponent(lockMsg));
    }

    const auditMeta = getRequestAuditMeta(c);
    const user = await findUserByEmail(c.env.DB, email);
    if (!user) {
        await verifyPassword(password, DUMMY_PBKDF2_HASH);
        await recordLoginFailure(c, email);
        await logActivity(c.env.DB, {
            action: 'auth.login_failed',
            modelType: 'User',
            ...auditMeta,
            metadata: { email, reason: 'user_not_found' }
        });
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Unauthorized', message: 'As credenciais informadas não correspondem aos nossos registros.' }, 401);
        }
        return c.redirect('/login?error=' + encodeURIComponent('E-mail ou senha incorretos.'));
    }

    const { valid, needsRehash } = await verifyPassword(password, user.password);

    if (!valid) {
        await recordLoginFailure(c, email);
        await logActivity(c.env.DB, {
            userId: user.id,
            action: 'auth.login_failed',
            modelType: 'User',
            modelId: user.id,
            ...auditMeta,
            metadata: { email, reason: 'invalid_password' }
        });
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Unauthorized', message: 'As credenciais informadas não correspondem aos nossos registros.' }, 401);
        }
        return c.redirect('/login?error=' + encodeURIComponent('E-mail ou senha incorretos.'));
    }

    if (!user.is_active) {
        await logActivity(c.env.DB, {
            userId: user.id,
            action: 'auth.login_failed',
            modelType: 'User',
            modelId: user.id,
            ...auditMeta,
            metadata: { email, reason: 'account_inactive' }
        });
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Forbidden', message: 'Esta conta de usuário está desativada.' }, 403);
        }
        return c.redirect('/login?error=' + encodeURIComponent('Sua conta de usuário está desativada.'));
    }

    await clearLoginFailures(c, email);

    // Se a senha precisar de re-hash para PBKDF2, atualiza no D1 de forma transparente
    if (needsRehash) {
        const newHash = await hashPassword(password);
        await updateUserPassword(c.env.DB, user.id, newHash);
    }

    // Registra último login e evento de auditoria
    await c.env.DB.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").bind(user.id).run();
    await logActivity(c.env.DB, {
        userId: user.id,
        action: 'auth.login_success',
        modelType: 'User',
        modelId: user.id,
        ...auditMeta,
        metadata: { role: user.role, remember }
    });

    const sessionPayload = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || null,
        company: user.company || null,
        role: user.role,
        is_active: Boolean(user.is_active)
    };

    // Evita sessão órfã caso este mesmo navegador já possua um cookie de sessão anterior
    const previousBrowserSessionId = c.get('sessionId');
    if (previousBrowserSessionId) {
        await destroySession(c.env, previousBrowserSessionId);
    }

    const clientIp = auditMeta.ipAddress || undefined;
    const userAgent = auditMeta.userAgent || undefined;

    const { sessionId, cookieHeader } = await createSession(
        c.env,
        sessionPayload,
        clientIp,
        userAgent,
        remember
    );

    // Política de Sessão Única Estrita (Admin/Staff e Cliente):
    // Um novo login encerra imediatamente qualquer sessão anterior da mesma conta em outros dispositivos.
    const replacedSessions = await destroyAllUserSessionsExcept(c.env, user.id, sessionId, {
        reason: 'concurrent_login'
    });

    if (replacedSessions.length > 0) {
        await logActivity(c.env.DB, {
            userId: user.id,
            action: 'auth.session_replaced',
            modelType: 'User',
            modelId: user.id,
            ...auditMeta,
            metadata: {
                role: user.role,
                replaced_count: replacedSessions.length,
                previous_ips: replacedSessions.map((s) => s.ip_address).filter(Boolean)
            }
        });

        const fromDifferentContext = replacedSessions.some(
            (s) =>
                (Boolean(s.ip_address) && Boolean(clientIp) && s.ip_address !== clientIp) ||
                (Boolean(s.user_agent) && Boolean(userAgent) && s.user_agent !== userAgent)
        );

        if (fromDifferentContext && c.env.RESEND_API_KEY && user.email && !user.email.endsWith('.local')) {
            const appUrl = (c.env.APP_URL || 'https://gundjatech.com').replace(/\/$/, '');
            const safeIp = escapeEmailHtml(clientIp || 'Não identificado');
            const safeUa = escapeEmailHtml((userAgent || 'Navegador não identificado').slice(0, 140));
            try {
                await sendEmail(c.env, {
                    to: user.email,
                    subject: 'Alerta de Segurança • Novo acesso à sua conta GundjaTech',
                    html: renderEmailTemplate(
                        'Novo Login Detectado',
                        `<p>Olá, <strong>${escapeEmailHtml(user.name)}</strong>!</p>
                         <p>Identificamos um novo login na sua conta e, por política de <strong>sessão única</strong>, o acesso anterior foi desconectado automaticamente.</p>
                         <p style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;font-size:13px;color:#0f172a;">
                            <strong>IP:</strong> ${safeIp}<br/>
                            <strong>Dispositivo/Navegador:</strong> ${safeUa}
                         </p>
                         <p>Se foi você, nenhuma ação é necessária. Caso não reconheça este acesso, redefina sua senha imediatamente.</p>`,
                        { text: 'Redefinir minha senha', url: `${appUrl}/esqueci-minha-senha` }
                    )
                });
            } catch {
                // Falha no envio de e-mail não deve bloquear o login
            }
        }
    }

    c.header('Set-Cookie', cookieHeader);

    if (c.req.header('accept')?.includes('application/json')) {
        return c.json({
            ok: true,
            message: 'Autenticado com sucesso',
            user: sessionPayload,
            replaced_previous_sessions: replacedSessions.length
        });
    }

    const redirectUrl = sessionPayload.role === 'client' ? '/portal/dashboard' : '/admin/dashboard';
    return c.redirect(redirectUrl);
});

// ----------------------------------------------------
// LOGOUT & LOGOUT ALL
// ----------------------------------------------------
authRoutes.post('/logout', requireAuth, async (c) => {
    const user = c.get('user');
    const sessionId = c.get('sessionId');
    if (sessionId) {
        const clearCookie = await destroySession(c.env, sessionId);
        c.header('Set-Cookie', clearCookie);
    }

    await logActivity(c.env.DB, {
        userId: user?.id ?? null,
        action: 'auth.logout',
        modelType: 'User',
        modelId: user?.id ?? null,
        ...getRequestAuditMeta(c)
    });

    if (c.req.header('accept')?.includes('application/json')) {
        return c.json({ ok: true, message: 'Sessão encerrada com sucesso.' });
    }

    return c.redirect('/login');
});

authRoutes.post('/logout-all', requireAuth, async (c) => {
    const user = c.get('user');
    const sessionId = c.get('sessionId');

    if (user) {
        await destroyAllUserSessions(c.env, user.id);
    }
    if (sessionId) {
        const clearCookie = await destroySession(c.env, sessionId);
        c.header('Set-Cookie', clearCookie);
    }

    await logActivity(c.env.DB, {
        userId: user?.id ?? null,
        action: 'auth.logout_all',
        modelType: 'User',
        modelId: user?.id ?? null,
        ...getRequestAuditMeta(c)
    });

    return c.json({ ok: true, message: 'Todas as sessões ativas foram desconectadas.' });
});

// ----------------------------------------------------
// CADASTRO / REGISTRO (Estrutura idêntica a resources/views/auth/register.blade.php)
// ----------------------------------------------------
authRoutes.get('/cadastro', requireGuest, async (c) => {
    let email = c.req.query('email') || null;
    let name: string | null = null;
    let company: string | null = null;
    let phone: string | null = null;
    let status = c.req.query('status') || null;

    const protocol = (c.req.query('protocol') || '').trim().toUpperCase();
    const claim = (c.req.query('claim') || '').trim();
    if (protocol && claim && /^GNDJ-\d{8}-[A-Z0-9]{4}$/.test(protocol) && c.env?.SESSION_SECRET && c.env?.DB) {
        try {
            const validClaim = await hmacVerify(`signup-claim:${protocol}`, claim, c.env.SESSION_SECRET);
            if (validClaim) {
                const reqRow = await c.env.DB.prepare(
                    `SELECT name, email, phone, company FROM service_requests WHERE protocol = ? LIMIT 1`
                )
                    .bind(protocol)
                    .first<{ name?: string | null; email?: string | null; phone?: string | null; company?: string | null }>();
                if (reqRow) {
                    name = reqRow.name || null;
                    email = reqRow.email || email;
                    phone = reqRow.phone || null;
                    company = reqRow.company || null;
                    if (!status) {
                        status = `Dados da solicitação ${protocol} preenchidos! Defina apenas sua senha para acompanhar tudo no Portal do Cliente.`;
                    }
                }
            }
        } catch {}
    }

    return c.html(
        renderAuthBladePage('register', {
            error: c.req.query('error') || null,
            status,
            email,
            name,
            company,
            phone
        })
    );
});

authRoutes.post('/cadastro', rateLimit({ keyPrefix: 'auth_register', maxRequests: 10, windowSeconds: 600 }), async (c) => {
    const body = await c.req.parseBody();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const passwordConfirmation = body.password_confirmation !== undefined ? String(body.password_confirmation) : undefined;
    const company = String(body.company || body.company_name || '').trim();
    const phone = String(body.phone || '').trim();
    const accept = c.req.header('accept') || '';
    const wantsHtml = accept.includes('text/html') && !accept.includes('application/json');

    const pwdCheck = validatePasswordPolicy(password);
    if (!name || !email || !pwdCheck.valid) {
        const msg = !name || !email
            ? 'Preencha nome, e-mail e uma senha segura.'
            : (pwdCheck.message || 'A senha informada não atende à política mínima de segurança.');
        if (wantsHtml) {
            return c.redirect('/cadastro?error=' + encodeURIComponent(msg) + '&email=' + encodeURIComponent(email));
        }
        return c.json({ error: 'Campos inválidos', message: msg }, 422);
    }

    if ((passwordConfirmation !== undefined || wantsHtml) && password !== (passwordConfirmation ?? '')) {
        const msg = 'A confirmação de senha não confere com a senha informada.';
        if (wantsHtml) {
            return c.redirect('/cadastro?error=' + encodeURIComponent(msg) + '&email=' + encodeURIComponent(email));
        }
        return c.json({ error: 'Confirmação inválida', message: msg }, 422);
    }

    const existingUser = await findUserByEmail(c.env.DB, email);
    if (existingUser) {
        const msg = 'Este endereço de e-mail já possui uma conta. Faça login ou utilize "Esqueceu a senha?".';
        if (wantsHtml) {
            return c.redirect('/cadastro?error=' + encodeURIComponent(msg) + '&email=' + encodeURIComponent(email));
        }
        return c.json({ error: 'Email já cadastrado', message: msg }, 422);
    }

    // Regra de Governança & Segurança:
    // Impede criação de usuários fantasmas/desnecessários em /cadastro se o e-mail não possuir
    // um cadastro de cliente (ainda sem usuário vinculado) com Orçamento Enviado/Aprovado, Projeto Ativo ou Serviço Contínuo.
    let authorizedClient: { id: number; name?: string | null; phone?: string | null; company?: string | null } | null = null;
    try {
        if (c.env.DB) {
            const clientRow = await c.env.DB.prepare(
                `SELECT c.id, c.name, c.phone, c.company
                 FROM clients c
                 WHERE lower(c.email) = lower(?)
                   AND c.user_id IS NULL
                   AND (
                       EXISTS (SELECT 1 FROM quotations q WHERE q.client_id = c.id AND q.status IN ('sent', 'approved'))
                       OR EXISTS (SELECT 1 FROM projects p WHERE p.client_id = c.id AND p.status IN ('planning', 'in_progress', 'reviewing'))
                       OR EXISTS (SELECT 1 FROM domains d WHERE d.client_id = c.id AND d.status = 'active')
                       OR EXISTS (SELECT 1 FROM advertising_campaigns a WHERE a.client_id = c.id AND a.status = 'active')
                   )
                 LIMIT 1`
            ).bind(email).first<{ id: number; name?: string | null; phone?: string | null; company?: string | null }>();
            authorizedClient = clientRow || null;
        }
    } catch {}

    if (!authorizedClient) {
        const msg = 'O acesso ao Portal do Cliente é liberado automaticamente assim que o seu orçamento oficial for emitido pela nossa equipe. Enquanto sua solicitação estiver em análise inicial, acompanhe pelo protocolo em /acompanhar-solicitacao.';
        if (c.req.header('accept')?.includes('application/json')) {
            return c.json({ error: 'Acesso restrito a clientes com orçamento ou projeto ativo', message: msg }, 403);
        }
        return c.redirect('/cadastro?error=' + encodeURIComponent(msg));
    }

    // Segurança Multi-Tenant (Anti-Account Takeover):
    // Nunca autentica imediatamente um cadastro por e-mail não verificado nem usa a senha enviada sem comprovar posse da caixa postal.
    // Provisiona a conta com senha aleatória de alta entropia e envia link assinado de ativação para o e-mail oficial do cliente.
    const randomInitialHash = await hashPassword(generateRandomToken(32));
    const newUser = await createUser(c.env.DB, {
        name: String(authorizedClient.name || name).trim(),
        email,
        passwordHash: randomInitialHash,
        role: 'client',
        phone: authorizedClient.phone || phone || null,
        company: authorizedClient.company || company || null
    });

    const activationToken = generateRandomToken(32);
    const activationTokenHash = await sha256Hex(activationToken);
    await c.env.DB.prepare(
        `INSERT INTO password_reset_tokens (email, token, created_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(email) DO UPDATE SET token = excluded.token, created_at = datetime('now')`
    ).bind(email, activationTokenHash).run();

    const baseUrl = (c.env.APP_URL || new URL(c.req.url).origin).replace(/\/+$/, '');
    const activationUrl = `${baseUrl}/redefinir-senha/${activationToken}?email=${encodeURIComponent(email)}`;
    await sendPortalInviteEmail(c.env, email, newUser.name, activationUrl);

    await logActivity(c.env.DB, {
        userId: newUser.id,
        action: 'auth.register_activation_sent',
        modelType: 'User',
        modelId: newUser.id,
        ...getRequestAuditMeta(c),
        metadata: { client_id: newUser.client_id ?? null }
    });

    const activationMsg = 'Para proteger seus dados, enviamos um link seguro de ativação para o seu e-mail cadastrado. Acesse sua caixa de entrada para definir sua senha e entrar no Portal.';
    if (c.req.header('accept')?.includes('application/json')) {
        return c.json({ ok: true, activation_required: true, message: activationMsg }, 202);
    }

    return c.redirect('/login?status=' + encodeURIComponent(activationMsg) + '&email=' + encodeURIComponent(email));
});

// ----------------------------------------------------
// RECUPERAÇÃO DE SENHA (Estrutura idêntica a resources/views/auth/forgot-password.blade.php)
// ----------------------------------------------------
authRoutes.get('/esqueci-minha-senha', requireGuest, (c) => {
    return c.html(
        renderAuthBladePage('forgot', {
            error: c.req.query('error') || null,
            status: c.req.query('status') || null
        })
    );
});

authRoutes.post('/esqueci-minha-senha', rateLimit({ keyPrefix: 'auth_forgot', maxRequests: 5, windowSeconds: 600 }), async (c) => {
    const body = await c.req.parseBody();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email) {
        return c.json({ error: 'Email obrigatório' }, 422);
    }

    const user = await findUserByEmail(c.env.DB, email);
    if (user) {
        const token = generateRandomToken(32);
        const tokenHash = await sha256Hex(token);
        await c.env.DB.prepare(
            `INSERT INTO password_reset_tokens (email, token, created_at)
             VALUES (?, ?, datetime('now'))
             ON CONFLICT(email) DO UPDATE SET token = excluded.token, created_at = datetime('now')`
        )
            .bind(email, tokenHash)
            .run();

        await sendPasswordResetEmail(c.env, email, user.name, token);
    }

    return c.html(
        renderAuthBladePage('forgot', {
            status: 'Se o endereço de e-mail estiver cadastrado em nosso sistema, você receberá um link com instruções para redefinir sua senha.'
        })
    );
});

// ----------------------------------------------------
// REDEFINIR SENHA (Estrutura idêntica a resources/views/auth/reset-password.blade.php)
// ----------------------------------------------------
authRoutes.get('/redefinir-senha/:token', (c) => {
    const token = c.req.param('token');
    const email = c.req.query('email') || '';

    return c.html(
        renderAuthBladePage('reset', {
            token,
            email,
            error: c.req.query('error') || null
        })
    );
});

const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000; // 60 minutos

authRoutes.post('/redefinir-senha', rateLimit({ keyPrefix: 'auth_reset', maxRequests: 10, windowSeconds: 600 }), async (c) => {
    const body = await c.req.parseBody();
    const token = String(body.token || '');
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const passwordConfirmation = body.password_confirmation !== undefined ? String(body.password_confirmation) : undefined;
    const accept = c.req.header('accept') || '';
    const wantsHtml = accept.includes('text/html') && !accept.includes('application/json');

    const pwdCheck = validatePasswordPolicy(password);
    if (!token || !email || !pwdCheck.valid) {
        const msg = !token || !email ? 'Token e e-mail são obrigatórios.' : (pwdCheck.message || 'Senha inválida.');
        if (wantsHtml && token) {
            return c.redirect(`/redefinir-senha/${encodeURIComponent(token)}?email=${encodeURIComponent(email)}&error=${encodeURIComponent(msg)}`);
        }
        return c.json({ error: 'Dados inválidos', message: msg }, 422);
    }

    if (passwordConfirmation !== undefined && password !== passwordConfirmation) {
        const msg = 'A confirmação de senha não confere com a nova senha.';
        if (wantsHtml) {
            return c.redirect(`/redefinir-senha/${encodeURIComponent(token)}?email=${encodeURIComponent(email)}&error=${encodeURIComponent(msg)}`);
        }
        return c.json({ error: 'Confirmação inválida', message: msg }, 422);
    }

    const resetRecord = await c.env.DB.prepare(
        `SELECT token, created_at FROM password_reset_tokens WHERE email = ?`
    )
        .bind(email)
        .first<{ token: string; created_at: string }>();

    const providedHash = await sha256Hex(token);
    const tokenMatches = Boolean(
        resetRecord && timingSafeEqual(resetRecord.token, providedHash)
    );

    let isExpired = true;
    if (resetRecord?.created_at) {
        const normalizedIso = resetRecord.created_at.includes('T')
            ? resetRecord.created_at
            : resetRecord.created_at.replace(' ', 'T') + 'Z';
        const createdMs = Date.parse(normalizedIso);
        if (Number.isFinite(createdMs) && Date.now() - createdMs <= PASSWORD_RESET_TTL_MS) {
            isExpired = false;
        }
    }

    if (!resetRecord || !tokenMatches || isExpired) {
        if (isExpired) {
            await c.env.DB.prepare(`DELETE FROM password_reset_tokens WHERE email = ?`).bind(email).run();
        }
        return c.html(`<!DOCTYPE html>
            <html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Link Expirado • GundjaTech</title></head>
            <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(60% 55% at 80% 10%,rgba(228,163,24,.18),transparent 65%),#05060F;color:#FFFFFF;font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;">
                <div style="max-width:440px;width:100%;background:#0D101D;border:1px solid rgba(228,163,24,.32);border-radius:18px;padding:34px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.5);">
                    <div style="font-size:20px;font-weight:800;margin-bottom:18px;">Gundja<span style="color:#E4A318;">Tech</span></div>
                    <h2 style="color:#FCA5A5;margin:0 0 10px;font-size:20px;">Token Inválido ou Expirado</h2>
                    <p style="color:#C9CCE0;font-size:14px;line-height:1.6;margin:0 0 24px;">O link de recuperação utilizado não é mais válido. Solicite um novo link para redefinir sua senha.</p>
                    <a href="/esqueci-minha-senha" style="display:inline-block;background:#E4A318;color:#05060F;padding:12px 24px;text-decoration:none;font-weight:800;font-size:14px;border-radius:999px;">Solicitar novo link</a>
                </div>
            </body></html>
        `, 400);
    }

    const user = await findUserByEmail(c.env.DB, email);
    if (!user) {
        return c.redirect('/login');
    }

    const newHash = await hashPassword(password);
    await updateUserPassword(c.env.DB, user.id, newHash);

    // Remove token usado e revoga todas as sessões anteriores
    await c.env.DB.prepare(`DELETE FROM password_reset_tokens WHERE email = ?`).bind(email).run();
    await destroyAllUserSessions(c.env, user.id);

    await logActivity(c.env.DB, {
        userId: user.id,
        action: 'auth.password_reset',
        modelType: 'User',
        modelId: user.id,
        ...getRequestAuditMeta(c)
    });

    return c.html(`<!DOCTYPE html>
        <html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Senha Alterada • GundjaTech</title></head>
        <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(60% 55% at 80% 10%,rgba(228,163,24,.18),transparent 65%),#05060F;color:#FFFFFF;font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;">
            <div style="max-width:440px;width:100%;background:#0D101D;border:1px solid rgba(228,163,24,.35);border-radius:18px;padding:34px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.5);">
                <div style="font-size:20px;font-weight:800;margin-bottom:18px;">Gundja<span style="color:#E4A318;">Tech</span></div>
                <h2 style="color:#F5CA5C;margin:0 0 10px;font-size:20px;">Senha Alterada com Sucesso!</h2>
                <p style="color:#C9CCE0;font-size:14px;line-height:1.6;margin:0 0 24px;">Sua nova senha já está ativa. Você pode agora acessar o Portal com segurança.</p>
                <a href="/login" style="display:inline-block;background:#E4A318;color:#05060F;padding:12px 26px;text-decoration:none;font-weight:800;font-size:14px;border-radius:999px;">Ir para o Login</a>
            </div>
        </body></html>
    `);
});
