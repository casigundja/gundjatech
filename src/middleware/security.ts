import { MiddlewareHandler } from 'hono';
import { Env, AppVariables } from '../types/env';

/**
 * Injeta Security Headers padrão na resposta (HSTS, CSP, etc.)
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
        "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: data:; connect-src 'self' https:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'"
    );
};

/**
 * Middleware CSRF baseado em verificação de Origin/Referer (Fetch Metadata / Same-Origin)
 * para endpoints de mutação HTML (POST/PUT/DELETE/PATCH).
 * Rotas /api/* possuem mecanismos próprios (webhooks/tokens).
 */
export const csrfProtection: MiddlewareHandler<{ Bindings: Env; Variables: AppVariables }> = async (c, next) => {
    const path = c.req.path;
    const method = c.req.method.toUpperCase();

    const isCookieAuthenticatedApi = path.startsWith('/api/account') || path.startsWith('/api/uploads');
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        return next();
    }
    if (path.startsWith('/api/') && !isCookieAuthenticatedApi) {
        return next();
    }

    const requestOrigin = new URL(c.req.url).origin;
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
