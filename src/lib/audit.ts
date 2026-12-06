import type { Context } from 'hono';

export interface ActivityLogEntry {
    userId?: number | null;
    action: string;
    modelType?: string | null;
    modelId?: number | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, unknown> | null;
}

const SENSITIVE_KEY_PATTERN = /(password|passwd|secret|token|cookie|authorization|api[_-]?key|access[_-]?key|private[_-]?key|otp|totp|code|csrf|cvv|card)/i;

/**
 * Remove recursivamente valores de chaves sensíveis antes de gravar metadados na trilha de auditoria.
 */
export function sanitizeAuditMetadata(value: unknown, depth = 0): unknown {
    if (value === null || value === undefined) return value;
    if (depth > 4) return '[TRUNCATED]';

    if (Array.isArray(value)) {
        return value.slice(0, 50).map((item) => sanitizeAuditMetadata(item, depth + 1));
    }

    if (typeof value === 'object') {
        const clean: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
            if (SENSITIVE_KEY_PATTERN.test(key)) {
                clean[key] = '[REDACTED]';
            } else {
                clean[key] = sanitizeAuditMetadata(val, depth + 1);
            }
        }
        return clean;
    }

    if (typeof value === 'string' && value.length > 500) {
        return value.slice(0, 500) + '…';
    }

    return value;
}

export function getRequestAuditMeta(c: Context): { ipAddress: string | null; userAgent: string | null } {
    const ip = c.req.header('cf-connecting-ip')
        || c.req.header('x-forwarded-for')?.split(',')[0]?.trim()
        || null;
    const ua = c.req.header('user-agent')?.slice(0, 300) || null;
    return { ipAddress: ip, userAgent: ua };
}

/**
 * Grava evento estruturado na tabela oficial `activity_logs` com redação automática de segredos.
 */
export async function logActivity(db: D1Database | undefined, entry: ActivityLogEntry): Promise<void> {
    if (!db) return;
    try {
        const sanitizedMeta = entry.metadata ? sanitizeAuditMetadata(entry.metadata) : null;
        const metadataJson = sanitizedMeta ? JSON.stringify(sanitizedMeta) : null;
        const safeUserId = entry.userId && Number.isFinite(Number(entry.userId)) ? Number(entry.userId) : null;
        const safeModelId = entry.modelId && Number.isFinite(Number(entry.modelId)) ? Number(entry.modelId) : null;

        await db.prepare(
            `INSERT INTO activity_logs (user_id, action, model_type, model_id, ip_address, user_agent, metadata, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
        )
            .bind(
                safeUserId,
                entry.action.slice(0, 120),
                entry.modelType ? entry.modelType.slice(0, 80) : null,
                safeModelId,
                entry.ipAddress ? entry.ipAddress.slice(0, 80) : null,
                entry.userAgent ? entry.userAgent.slice(0, 300) : null,
                metadataJson
            )
            .run();
    } catch {
        // Auditoria nunca deve quebrar o fluxo principal caso o DB esteja em modo mock mínimo
    }
}
