import { MiddlewareHandler } from 'hono';
import { Env, AppVariables } from '../types/env';
import { generateRandomToken, timingSafeEqual } from '../lib/crypto';

const CSRF_COOKIE_NAME = 'gt_csrf';
const PUBLIC_CACHEABLE_PATHS = new Set([
    '/sitemap.xml',
    '/feed.xml',
    '/ads.txt',
    '/app-ads.txt',
    '/.well-known/security.txt'
]);

const SENSITIVE_NO_STORE_RE =
    /^\/(admin|portal|minha-conta|login|cadastro|auth|esqueci-minha-senha|esqueci-senha|redefinir-senha|ativar-conta|solicitar-orcamento|solicitar-servico|acompanhar-solicitacao|api\/account|api\/uploads)(\/|$)/;

function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
    if (!cookieHeader) return null;
    for (const part of cookieHeader.split(';')) {
        const idx = part.indexOf('=');
        if (idx <= 0) continue;
        const k = part.slice(0, idx).trim();
        if (k === name) {
            return part.slice(idx + 1).trim();
        }
    }
    return null;
}

function isValidCsrfToken(token: string | null | undefined): token is string {
    return Boolean(token && /^[a-zA-Z0-9_-]{32,128}$/.test(token));
}

function appendVaryCookie(existingVary: string | null): string {
    if (!existingVary) return 'Cookie';
    const items = existingVary
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    if (!items.some((v) => v.toLowerCase() === 'cookie')) {
        items.push('Cookie');
    }
    return items.join(', ');
}

function injectCsrfIntoHtml(html: string, csrfToken: string): string {
    const safeToken = csrfToken.replace(/[^a-zA-Z0-9_-]/g, '');
    let out = html.replace(
        /(<script\b[^>]*>[\s\S]*?<\/script>)|(<form\b(?=[^>]*\bmethod\s*=\s*["']?post["']?)[^>]*>)/gi,
        (match, scriptBlock: string | undefined, formOpen: string | undefined) => {
            if (scriptBlock) return scriptBlock;
            return `${formOpen}<input type="hidden" name="_csrf" value="${safeToken}">`;
        }
    );

    if (!/meta\s+name=["']csrf-token["']/i.test(out) && /<\/head>/i.test(out)) {
        const headSnippet =
            `<meta name="csrf-token" content="${safeToken}">` +
            `<script>(function(){if(window.__gtCsrfFetch)return;window.__gtCsrfFetch=1;var o=window.fetch;if(!o)return;window.fetch=function(i,n){try{var r=n?Object.assign({},n):{};var m=(r.method||(i&&typeof i==='object'&&i.method)||'GET').toUpperCase();if(m!=='GET'&&m!=='HEAD'&&m!=='OPTIONS'){var raw=typeof i==='string'?i:(i&&i.url)||'';var u=new URL(raw,location.href);if(u.origin===location.origin){var tk=(document.cookie.match(/(?:^|;\\s*)gt_csrf=([^;]+)/)||[])[1]||(document.querySelector('meta[name="csrf-token"]')||{}).content||'';if(tk){var h=new Headers(r.headers||(i&&typeof i==='object'&&i.headers)||undefined);if(!h.has('X-CSRF-Token'))h.set('X-CSRF-Token',decodeURIComponent(tk));r.headers=h;return o.call(this,i,r);}}}}catch(e){}return o.call(this,i,n);};})();</script>`;
        out = out.replace(/<\/head>/i, `${headSnippet}</head>`);
    }

    return out;
}

async function extractSubmittedCsrfToken(c: any): Promise<string | null> {
    const headerToken = (c.req.header('x-csrf-token') || '').trim();
    if (headerToken) return headerToken;

    const contentType = (c.req.header('content-type') || '').toLowerCase();
    try {
        const cloned = c.req.raw.clone();
        if (contentType.includes('application/x-www-form-urlencoded')) {
            const rawText = await cloned.text();
            const val = new URLSearchParams(rawText).get('_csrf');
            return val ? val.trim() : null;
        }
        if (contentType.includes('multipart/form-data')) {
            const fd = await cloned.formData();
            const val = fd.get('_csrf');
            return typeof val === 'string' ? val.trim() : null;
        }
        if (contentType.includes('application/json')) {
            const parsed = (await cloned.json()) as Record<string, unknown>;
            return typeof parsed?._csrf === 'string' ? parsed._csrf.trim() : null;
        }
    } catch {
        // Corpo ausente ou malformado — tratado abaixo como ausente
    }

    return null;
}

/**
 * Injeta Security Headers padrão na resposta (HSTS, CSP sem CDN externo, anti-clickjacking)
 * e proteção contra exposição de sessão via cache (Cache-Control: private, no-store + Vary: Cookie).
 */
export const securityHeaders: MiddlewareHandler<{ Bindings: Env; Variables: AppVariables }> = async (c, next) => {
    await next();

    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('X-XSS-Protection', '1; mode=block');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    c.header(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: data:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'"
    );

    const path = c.req.path;
    const contentType = (c.res.headers.get('content-type') || '').toLowerCase();
    const isHtml = contentType.includes('text/html');
    const isSensitiveRoute = SENSITIVE_NO_STORE_RE.test(path);
    const hasAuthUser = Boolean(c.get('user'));
    const hasSessionCookie = (c.req.header('cookie') || '').includes('gt_session=');
    const setsCookie = Boolean(c.res.headers.get('set-cookie'));
    const isPublicStaticDoc = PUBLIC_CACHEABLE_PATHS.has(path);

    if (
        isSensitiveRoute ||
        isHtml ||
        setsCookie ||
        ((hasAuthUser || hasSessionCookie) && !isPublicStaticDoc)
    ) {
        const existingCc = (c.res.headers.get('cache-control') || '').toLowerCase();
        const alreadyPrivateNoStore = existingCc.includes('private') && existingCc.includes('no-store');
        if (!alreadyPrivateNoStore) {
            c.header('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        }
        c.header('Pragma', 'no-cache');
        c.header('Vary', appendVaryCookie(c.res.headers.get('vary')));
    }
};

/**
 * Middleware CSRF em duas camadas:
 * 1) Verificação Origin / Referer / Sec-Fetch-Site (fail-closed em produção para navegadores/sessões)
 * 2) Double-Submit CSRF Token (cookie gt_csrf + input _csrf / header X-CSRF-Token)
 * Rotas /api/* de webhooks/públicas possuem mecanismos próprios (HMAC/rate-limit/honeypot).
 */
export const csrfProtection: MiddlewareHandler<{ Bindings: Env; Variables: AppVariables }> = async (c, next) => {
    const path = c.req.path;
    const method = c.req.method.toUpperCase();
    const reqUrl = new URL(c.req.url);

    // Em requisições GET HTML, garante cookie gt_csrf e injeta campo _csrf + meta/fetch helper
    if (method === 'GET') {
        await next();

        const contentType = (c.res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('text/html') && c.res.status >= 200 && c.res.status < 300) {
            const existingCookieToken = parseCookieValue(c.req.header('cookie'), CSRF_COOKIE_NAME);
            const hasValidCookie = isValidCsrfToken(existingCookieToken);
            const csrfToken = hasValidCookie ? existingCookieToken : generateRandomToken(32);

            try {
                const html = await c.res.text();
                const transformed = injectCsrfIntoHtml(html, csrfToken);
                const headers = new Headers(c.res.headers);
                headers.delete('content-length');

                if (!hasValidCookie) {
                    const envName = String(c.env?.APP_ENV || c.env?.ENVIRONMENT || '').toLowerCase();
                    const isSecure = reqUrl.protocol === 'https:' || envName === 'production';
                    headers.append(
                        'Set-Cookie',
                        `${CSRF_COOKIE_NAME}=${csrfToken}; Path=/; SameSite=Lax${isSecure ? '; Secure' : ''}`
                    );
                }

                c.res = new Response(transformed, {
                    status: c.res.status,
                    statusText: c.res.statusText,
                    headers
                });
            } catch {
                // Mantém resposta original se o corpo não puder ser transformado
            }
        }
        return;
    }

    if (method === 'HEAD' || method === 'OPTIONS') {
        return next();
    }

    const isCookieAuthenticatedApi = path.startsWith('/api/account') || path.startsWith('/api/uploads');
    if (path.startsWith('/api/') && !isCookieAuthenticatedApi) {
        return next();
    }

    const requestOrigin = reqUrl.origin;
    const originHeader = c.req.header('origin');
    const refererHeader = c.req.header('referer');
    const secFetchSite = (c.req.header('sec-fetch-site') || '').toLowerCase();

    if (originHeader === 'null' || secFetchSite === 'cross-site') {
        return c.json(
            { error: 'Forbidden', message: 'Requisição bloqueada por proteção CSRF (origem cross-site ou nula).' },
            403
        );
    }

    if (originHeader) {
        if (originHeader !== requestOrigin) {
            return c.json(
                { error: 'Forbidden', message: 'Requisição bloqueada por proteção CSRF (Origin inválido).' },
                403
            );
        }
    } else if (refererHeader) {
        try {
            const refOrigin = new URL(refererHeader).origin;
            if (refOrigin !== requestOrigin) {
                return c.json(
                    { error: 'Forbidden', message: 'Requisição bloqueada por proteção CSRF (Referer inválido).' },
                    403
                );
            }
        } catch {
            return c.json(
                { error: 'Forbidden', message: 'Requisição bloqueada por proteção CSRF (Referer malformado).' },
                403
            );
        }
    } else {
        // Fail-closed em produção quando cabeçalhos de origem estão ausentes em navegador/sessão
        const envName = String(c.env?.APP_ENV || c.env?.ENVIRONMENT || '').toLowerCase();
        const isProd = envName === 'production';
        const userAgent = c.req.header('user-agent') || '';
        const hasSessionCookie = (c.req.header('cookie') || '').includes('gt_session=');
        const isSameOriginFetch = secFetchSite === 'same-origin';

        if (isProd && !isSameOriginFetch && (hasSessionCookie || userAgent.includes('Mozilla/'))) {
            return c.json(
                { error: 'Forbidden', message: 'Requisição bloqueada por proteção CSRF (cabeçalhos de origem ausentes).' },
                403
            );
        }
    }

    // Camada 2: Validação Double-Submit CSRF (fail-closed contra adulteração do cookie gt_csrf)
    const csrfCookie = parseCookieValue(c.req.header('cookie'), CSRF_COOKIE_NAME);
    const hasCsrfCookie = csrfCookie !== null;
    const headerCsrf = (c.req.header('x-csrf-token') || '').trim();
    if (hasCsrfCookie || headerCsrf) {
        if (!isValidCsrfToken(csrfCookie)) {
            return c.json(
                {
                    error: 'Forbidden',
                    message: 'Cookie CSRF inválido ou adulterado. Recarregue a página e tente novamente.'
                },
                403
            );
        }
        const submittedToken = await extractSubmittedCsrfToken(c);
        if (!submittedToken || !timingSafeEqual(submittedToken, csrfCookie)) {
            return c.json(
                {
                    error: 'Forbidden',
                    message: 'Token CSRF inválido ou ausente. Recarregue a página e tente novamente.'
                },
                403
            );
        }
    }

    await next();
};

/**
 * Rate Limiter distribuído via Cloudflare KV_CACHE (proteção contra brute-force e spam).
 * Faz fallback silencioso caso KV_CACHE não esteja disponível no ambiente de teste.
 */
export function rateLimit(options: {
    keyPrefix: string;
    maxRequests: number;
    windowSeconds: number;
    message?: string;
}): MiddlewareHandler<{ Bindings: Env; Variables: AppVariables }> {
    return async (c, next) => {
        const kv = c.env?.KV_CACHE;
        if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') {
            return next();
        }

        const ip =
            c.req.header('cf-connecting-ip') ||
            c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
            'unknown';
        const windowBucket = Math.floor(Date.now() / (options.windowSeconds * 1000));
        const key = `rl:${options.keyPrefix}:${ip}:${windowBucket}`;

        try {
            const raw = await kv.get(key);
            const current = raw ? parseInt(raw, 10) || 0 : 0;

            if (current >= options.maxRequests) {
                const msg =
                    options.message ||
                    'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.';
                c.header('Retry-After', String(options.windowSeconds));
                if (c.req.path.startsWith('/api/') || c.req.header('accept')?.includes('application/json')) {
                    return c.json({ error: 'Too Many Requests', message: msg }, 429);
                }
                return c.text(msg, 429);
            }

            await kv.put(key, String(current + 1), {
                expirationTtl: Math.max(60, options.windowSeconds + 10)
            });
        } catch {
            // Falha de KV não deve derrubar o fluxo principal
        }

        await next();
    };
}

function getClientIp(c: any): string {
    return (
        c.req.header('cf-connecting-ip') ||
        c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
        'unknown'
    );
}

/**
 * Verifica se há bloqueio progressivo ativo para o IP ou e-mail no login.
 */
export async function checkLoginProgressiveLock(
    c: any,
    email: string
): Promise<{ locked: boolean; retryAfterSeconds: number }> {
    const kv = c.env?.KV_CACHE;
    if (!kv || typeof kv.get !== 'function') {
        return { locked: false, retryAfterSeconds: 0 };
    }
    const ip = getClientIp(c);
    const normEmail = email.trim().toLowerCase();
    const now = Math.floor(Date.now() / 1000);

    try {
        const [ipLockRaw, emailLockRaw] = await Promise.all([
            kv.get(`rl:login_lock:ip:${ip}`),
            normEmail ? kv.get(`rl:login_lock:email:${normEmail}`) : Promise.resolve(null)
        ]);
        const ipUntil = ipLockRaw ? parseInt(ipLockRaw, 10) || 0 : 0;
        const emailUntil = emailLockRaw ? parseInt(emailLockRaw, 10) || 0 : 0;
        const lockUntil = Math.max(ipUntil, emailUntil);
        if (lockUntil > now) {
            return { locked: true, retryAfterSeconds: lockUntil - now };
        }
    } catch { }
    return { locked: false, retryAfterSeconds: 0 };
}

/**
 * Registra falha de login por IP e por e-mail aplicando bloqueio progressivo (60s -> 300s -> 900s -> 3600s).
 */
export async function recordLoginFailure(c: any, email: string): Promise<void> {
    const kv = c.env?.KV_CACHE;
    if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') return;
    const ip = getClientIp(c);
    const normEmail = email.trim().toLowerCase();
    const now = Math.floor(Date.now() / 1000);

    const calcLockSeconds = (fails: number): number => {
        if (fails >= 16) return 3600;
        if (fails >= 12) return 900;
        if (fails >= 8) return 300;
        if (fails >= 5) return 60;
        return 0;
    };

    const keys = [`ip:${ip}`];
    if (normEmail) keys.push(`email:${normEmail}`);

    try {
        await Promise.all(
            keys.map(async (k) => {
                const failKey = `rl:login_fail:${k}`;
                const raw = await kv.get(failKey);
                const nextFails = (raw ? parseInt(raw, 10) || 0 : 0) + 1;
                await kv.put(failKey, String(nextFails), { expirationTtl: 3600 });

                const lockSec = calcLockSeconds(nextFails);
                if (lockSec > 0) {
                    await kv.put(`rl:login_lock:${k}`, String(now + lockSec), {
                        expirationTtl: Math.max(60, lockSec + 10)
                    });
                }
            })
        );
    } catch { }
}

/**
 * Limpa contadores de falha e bloqueio após login bem-sucedido.
 */
export async function clearLoginFailures(c: any, email: string): Promise<void> {
    const kv = c.env?.KV_CACHE;
    if (!kv || typeof kv.delete !== 'function') return;
    const ip = getClientIp(c);
    const normEmail = email.trim().toLowerCase();
    const keys = [`ip:${ip}`];
    if (normEmail) keys.push(`email:${normEmail}`);
    try {
        await Promise.all(
            keys.flatMap((k) => [kv.delete(`rl:login_fail:${k}`), kv.delete(`rl:login_lock:${k}`)])
        );
    } catch { }
}
