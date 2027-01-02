import { Hono } from 'hono';
import { Env, AppVariables } from './types/env';
import { securityHeaders, csrfProtection } from './middleware/security';
import { attachSession } from './middleware/auth';
import { pruneExpiredSessions } from './lib/session';

import { healthRoutes } from './routes/health';
import { authRoutes } from './routes/auth';
import { publicRoutes } from './routes/public';
import { chatRoutes } from './routes/chat';
import { whatsappRoutes } from './routes/whatsapp';
import { pixWebhookRoutes } from './routes/pix-webhook';
import { adminRoutes } from './routes/admin';
import { portalRoutes } from './routes/portal';
import { accountRoutes } from './routes/account';
import { uploadRoutes } from './routes/uploads';

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// Normalizar barra final → 301 para a versão canónica (sem barra)
app.use('*', async (c, next) => {
    const url = new URL(c.req.url);
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
        url.pathname = url.pathname.replace(/\/+$/, '');
        return c.redirect(url.toString(), 301);
    }
    return next();
});

// URLs antigas do blog (estrutura plana) → /blog/<slug>
const legacyBlogRedirects: Record<string, string> = {
    '/conteudo-tecnico-atraia-e-converta-clientes-com-expertise':
        '/blog/conteudo-tecnico-atraia-e-converta-clientes-com-expertise',
    '/entenda-o-que-e-aplicacao-web':
        '/blog/entenda-o-que-e-aplicacao-web',
    '/o-que-e-site-um-site-one-page':
        '/blog/o-que-e-site-um-site-one-page',
    '/area-do-cliente-como-criar-uma-conta-de-usuario-perfeita':
        '/blog/area-do-cliente-como-criar-uma-conta-de-usuario-perfeita',
    '/a-importancia-de-um-site-profissional-para-empresas-de-medio-e-grande-porte':
        '/blog/a-importancia-de-um-site-profissional-para-empresas-de-medio-e-grande-porte',
    '/favicon.png': '/img/favicon.svg',
    '/about': '/sobre',
};

app.use('*', async (c, next) => {
    const target = legacyBlogRedirects[c.req.path];
    if (target) return c.redirect(target, 301);
    return next();
});

// Middlewares Globais
app.use('*', securityHeaders);
app.use('*', csrfProtection);
app.use('*', attachSession);

// Ficheiros padrão de ads & segurança
app.get('/ads.txt', (c) =>
    c.text(
        '# gundjatech.com\n# Nenhum vendedor de inventário autorizado.\n',
        200,
        { 'Content-Type': 'text/plain; charset=utf-8' }
    )
);

app.get('/app-ads.txt', (c) =>
    c.text(
        '# gundjatech.com\n# Nenhum vendedor de inventário autorizado.\n',
        200,
        { 'Content-Type': 'text/plain; charset=utf-8' }
    )
);

app.get('/.well-known/security.txt', (c) =>
    c.text(
        'Contact: mailto:contato@gundjatech.com\n' +
            'Expires: 2027-12-31T00:00:00.000Z\n' +
            'Preferred-Languages: pt, en\n' +
            'Canonical: https://gundjatech.com/.well-known/security.txt\n',
        200,
        { 'Content-Type': 'text/plain; charset=utf-8' }
    )
);

// Montagem Modular de Rotas
app.route('/', healthRoutes);
app.route('/', authRoutes);
app.route('/auth', authRoutes);
app.route('/', uploadRoutes);
app.route('/minha-conta', accountRoutes);
app.route('/api/account', accountRoutes);
app.route('/api/chat', chatRoutes);
app.route('/api/webhooks/whatsapp', whatsappRoutes);
app.route('/api/webhooks/pix', pixWebhookRoutes);
app.route('/admin', adminRoutes);
app.route('/portal', portalRoutes);
app.route('/', publicRoutes);

// 404 Handler
app.notFound((c) => {
    if (c.req.path.startsWith('/api/') || c.req.header('accept')?.includes('application/json')) {
        return c.json({ error: 'Not Found', message: 'Endpoint não encontrado.' }, 404);
    }
    return c.html(`<!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>404 • GundjaTech</title>
        </head>
        <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(60% 55% at 80% 10%,rgba(228,163,24,.18),transparent 65%),#05060F;color:#FFFFFF;font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;">
            <div style="max-width:440px;width:100%;background:#0D101D;border:1px solid rgba(228,163,24,.32);border-radius:18px;padding:38px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.5);">
                <div style="font-size:18px;font-weight:800;margin-bottom:14px;">Gundja<span style="color:#E4A318;">Tech</span></div>
                <h1 style="color:#E4A318;font-size:52px;margin:0 0 8px;line-height:1;">404</h1>
                <p style="font-size:15px;color:#C9CCE0;margin:0 0 24px;">Página não encontrada ou endereço movido.</p>
                <a href="/" style="display:inline-block;background:#E4A318;color:#05060F;padding:12px 26px;border-radius:999px;font-weight:800;font-size:14px;text-decoration:none;">Voltar ao início</a>
            </div>
        </body>
        </html>
    `, 404);
});

// Error Handler (fail-closed: apenas development/local/test expõem detalhes internos)
app.onError((err, c) => {
    console.error('Unhandled Worker Error:', err);
    const envName = String(c.env?.APP_ENV || c.env?.ENVIRONMENT || '').toLowerCase();
    const isDev = envName === 'development' || envName === 'local' || envName === 'test';
    return c.json({
        error: 'Internal Server Error',
        message: isDev
            ? (err instanceof Error ? err.message : 'Erro interno do servidor')
            : 'Erro interno do servidor. Tente novamente em instantes.'
    }, 500);
});

// Cron Trigger para limpeza automática de sessões expiradas no D1
(app as unknown as { scheduled: (event: unknown, env: Env, ctx: unknown) => Promise<void> }).scheduled = async (_event, env) => {
    try {
        if (env?.DB) {
            await pruneExpiredSessions(env.DB);
        }
    } catch (cronErr) {
        console.error('[Cron scheduled] Erro ao limpar sessões expiradas:', cronErr);
    }
};

export default app;
