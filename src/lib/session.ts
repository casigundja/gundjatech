import { Env, UserSessionPayload } from '../types/env';
import { generateRandomToken, hmacSign, hmacVerify } from './crypto';

const SESSION_COOKIE_NAME = 'gt_session';
const DEFAULT_SESSION_TTL = 60 * 60 * 24 * 7; // 7 dias
const REMEMBER_ME_TTL = 60 * 60 * 24 * 30; // 30 dias
const REVOKED_REASON_TTL = 60 * 60 * 24; // 24 horas para exibir aviso no dispositivo desconectado

export type SessionRevocationReason = 'concurrent_login';

export interface RevokedSessionInfo {
    id: string;
    ip_address?: string | null;
    user_agent?: string | null;
    last_activity?: number | null;
}

export const CLEAR_SESSION_COOKIE = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

interface StoredSessionPayload extends UserSessionPayload {
    __iat?: number;
    __exp?: number;
}

function stripSessionMeta(payload: StoredSessionPayload): UserSessionPayload {
    const { __iat: _iat, __exp: _exp, ...clean } = payload;
    return clean;
}

export async function createSession(
    env: Env,
    user: UserSessionPayload,
    ipAddress?: string,
    userAgent?: string,
    remember = false
): Promise<{ sessionId: string; cookieHeader: string }> {
    const sessionId = generateRandomToken(32);
    const ttl = remember ? REMEMBER_ME_TTL : DEFAULT_SESSION_TTL;
    const now = Math.floor(Date.now() / 1000);

    const storedPayload: StoredSessionPayload = {
        ...user,
        __iat: now,
        __exp: now + ttl
    };
    const payloadStr = JSON.stringify(storedPayload);

    // Persiste no D1
    await env.DB.prepare(
        `INSERT INTO sessions (id, user_id, ip_address, user_agent, payload, last_activity)
         VALUES (?, ?, ?, ?, ?, ?)`
    )
        .bind(sessionId, user.id, ipAddress || null, userAgent || null, payloadStr, now)
        .run();

    // Cache no KV
    try {
        await env.KV_SESSIONS.put(`session:${sessionId}`, payloadStr, { expirationTtl: ttl });
    } catch {
        // Fallback silencioso
    }

    const signature = await hmacSign(sessionId, env.SESSION_SECRET);
    const cookieValue = `${sessionId}.${signature}`;

    const cookieHeader = `${SESSION_COOKIE_NAME}=${cookieValue}; Path=/; Max-Age=${ttl}; HttpOnly; Secure; SameSite=Lax`;

    return { sessionId, cookieHeader };
}

async function extractVerifiedSessionId(
    env: Env,
    cookieHeader?: string | null
): Promise<string | null> {
    if (!cookieHeader) {
        return null;
    }

    const cookies = Object.fromEntries(
        cookieHeader.split(';').map((c) => {
            const [k, ...v] = c.trim().split('=');
            return [k, v.join('=')];
        })
    );

    const sessionCookie = cookies[SESSION_COOKIE_NAME];
    if (!sessionCookie || !sessionCookie.includes('.')) {
        return null;
    }

    const [sessionId, signature] = sessionCookie.split('.');
    const isValid = await hmacVerify(sessionId, signature, env.SESSION_SECRET);
    if (!isValid) {
        return null;
    }

    return sessionId;
}

export async function getSession(
    env: Env,
    cookieHeader?: string | null
): Promise<{ user: UserSessionPayload; sessionId: string } | null> {
    const state = await resolveSessionState(env, cookieHeader);
    if (state.user && state.sessionId) {
        return { user: state.user, sessionId: state.sessionId };
    }
    return null;
}

export async function resolveSessionState(
    env: Env,
    cookieHeader?: string | null
): Promise<
    | { user: UserSessionPayload; sessionId: string; revokedReason: null }
    | { user: null; sessionId: null; revokedReason: SessionRevocationReason | null }
> {
    const sessionId = await extractVerifiedSessionId(env, cookieHeader);
    if (!sessionId) {
        return { user: null, sessionId: null, revokedReason: null };
    }

    const now = Math.floor(Date.now() / 1000);

    const validateStoredPayload = async (rawPayload: string): Promise<UserSessionPayload | null> => {
        try {
            const parsed = JSON.parse(rawPayload) as StoredSessionPayload;
            if (typeof parsed.__exp === 'number' && parsed.__exp > 0 && now > parsed.__exp) {
                await destroySession(env, sessionId);
                return null;
            }
            if (typeof parsed.__iat === 'number' && parsed.id && env.KV_SESSIONS?.get) {
                try {
                    const revokedBeforeRaw = await env.KV_SESSIONS.get(`revoked_user:${parsed.id}`);
                    const revokedBefore = revokedBeforeRaw ? parseInt(revokedBeforeRaw, 10) || 0 : 0;
                    if (revokedBefore > 0 && parsed.__iat <= revokedBefore) {
                        await destroySession(env, sessionId);
                        return null;
                    }
                } catch {}
            }
            return stripSessionMeta(parsed);
        } catch {
            return null;
        }
    };

    // 1. Tenta KV primeiro
    try {
        const cached = await env.KV_SESSIONS.get(`session:${sessionId}`);
        if (cached) {
            const validUser = await validateStoredPayload(cached);
            if (validUser) {
                return { user: validUser, sessionId, revokedReason: null };
            }
            return { user: null, sessionId: null, revokedReason: null };
        }
    } catch {}

    // 2. Consulta D1
    let row: { payload: string; last_activity: number } | null = null;
    try {
        row = await env.DB.prepare(
            `SELECT payload, last_activity FROM sessions WHERE id = ?`
        )
            .bind(sessionId)
            .first<{ payload: string; last_activity: number }>();
    } catch {
        row = null;
    }

    if (!row) {
        // Verifica se a sessão foi derrubada por login concorrente em outro dispositivo
        let revokedReason: SessionRevocationReason | null = null;
        try {
            const marker = await env.KV_SESSIONS?.get(`revoked:${sessionId}`);
            if (marker === 'concurrent_login') {
                revokedReason = 'concurrent_login';
                try {
                    await env.KV_SESSIONS.delete(`revoked:${sessionId}`);
                } catch {}
            }
        } catch {}

        return { user: null, sessionId: null, revokedReason };
    }

    if (now - row.last_activity > REMEMBER_ME_TTL) {
        await destroySession(env, sessionId);
        return { user: null, sessionId: null, revokedReason: null };
    }

    const user = await validateStoredPayload(row.payload);
    if (!user) {
        return { user: null, sessionId: null, revokedReason: null };
    }
    return { user, sessionId, revokedReason: null };
}

export async function destroySession(env: Env, sessionId: string): Promise<string> {
    try {
        await env.DB.prepare(`DELETE FROM sessions WHERE id = ?`).bind(sessionId).run();
    } catch {}
    try {
        await env.KV_SESSIONS.delete(`session:${sessionId}`);
    } catch {}

    return CLEAR_SESSION_COOKIE;
}

export async function destroyAllUserSessionsExcept(
    env: Env,
    userId: number,
    keepSessionId: string,
    options?: { reason?: SessionRevocationReason }
): Promise<RevokedSessionInfo[]> {
    let revokedSessions: RevokedSessionInfo[] = [];
    try {
        const rows = await env.DB.prepare(
            `SELECT id, ip_address, user_agent, last_activity FROM sessions WHERE user_id = ? AND id != ?`
        )
            .bind(userId, keepSessionId)
            .all<RevokedSessionInfo>();
        revokedSessions = rows.results || [];
        for (const r of revokedSessions) {
            try {
                await env.KV_SESSIONS.delete(`session:${r.id}`);
            } catch {}
            if (options?.reason) {
                try {
                    await env.KV_SESSIONS.put(`revoked:${r.id}`, options.reason, { expirationTtl: REVOKED_REASON_TTL });
                } catch {}
            }
        }
    } catch {}

    try {
        await env.DB.prepare(
            `DELETE FROM sessions WHERE user_id = ? AND id != ?`
        )
            .bind(userId, keepSessionId)
            .run();
    } catch {}

    return revokedSessions;
}

export async function getActiveSessionInfo(
    db: D1Database | undefined,
    sessionId: string | null | undefined
): Promise<RevokedSessionInfo | null> {
    if (!db || !sessionId) return null;
    try {
        return await db.prepare(
            `SELECT id, ip_address, user_agent, last_activity FROM sessions WHERE id = ? LIMIT 1`
        )
            .bind(sessionId)
            .first<RevokedSessionInfo>();
    } catch {
        return null;
    }
}

export async function destroyAllUserSessions(env: Env, userId: number): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    try {
        await env.KV_SESSIONS?.put(`revoked_user:${userId}`, String(now), { expirationTtl: REMEMBER_ME_TTL });
    } catch {}

    try {
        const rows = await env.DB.prepare(
            `SELECT id FROM sessions WHERE user_id = ?`
        )
            .bind(userId)
            .all<{ id: string }>();
        for (const r of rows.results || []) {
            try {
                await env.KV_SESSIONS.delete(`session:${r.id}`);
            } catch {}
        }
    } catch {}

    await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(userId).run();
}

export async function pruneExpiredSessions(db: D1Database): Promise<number> {
    const cutoff = Math.floor(Date.now() / 1000) - REMEMBER_ME_TTL;
    const res = await db.prepare(`DELETE FROM sessions WHERE last_activity < ?`).bind(cutoff).run();
    return Number(res.meta?.changes || 0);
}
