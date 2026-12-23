import { Hono } from 'hono';
import { Env, AppVariables, UserRole } from '../types/env';
import { requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/security';
import { hasPermission } from '../lib/rbac';
import { getFile, putFile, generateStorageKey, streamR2Response, validateUploadMagicBytes } from '../lib/storage';

export const uploadRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const ALLOWED_UPLOAD_EXTS = new Set([
    'pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'avif',
    'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'zip', 'txt', 'csv', 'md', 'json'
]);
const BLOCKED_UPLOAD_MIME_PATTERNS = ['text/html', 'image/svg+xml', 'application/xhtml+xml', 'javascript', 'ecmascript'];
const ALLOWED_UPLOAD_FOLDERS = new Set(['general', 'chat', 'projects', 'requests', 'avatars', 'contratos', 'documentos']);
const PUBLIC_UPLOAD_FOLDERS = new Set(['avatars']);

/**
 * Rota pública/protegida de streaming de arquivos do bucket R2
 * Suporta cache headers HTTP, ETags e proteção contra Stored XSS / IDOR / RBAC
 */
uploadRoutes.get('/uploads/:key{.*}', async (c) => {
    const key = c.req.param('key');
    if (!key || key.includes('..') || key.includes('\\') || key.startsWith('/')) {
        return c.text('Key do arquivo inválida', 400);
    }

    // Bloqueia acesso não-autenticado, clientes (multi-tenant) e staff sem permissão modular para private/
    if (key.startsWith('private/')) {
        const user = c.get('user');
        if (!user) {
            return c.json({ error: 'Unauthenticated', message: 'Autenticação obrigatória para acessar arquivos privados.' }, 401);
        }
        if (user.role === 'client') {
            return c.json({ error: 'Forbidden', message: 'Use a rota autenticada do Portal do Cliente para baixar arquivos privados.' }, 403);
        }
        const role = user.role as UserRole;
        const effectivePerms = user.effectivePermissions;
        if (key.startsWith('private/receipts/')) {
            if (!hasPermission(role, 'finance.view', effectivePerms)) {
                return c.json({ error: 'Forbidden', message: 'Permissão finance.view obrigatória.' }, 403);
            }
        } else if (key.startsWith('private/projects/')) {
            if (!hasPermission(role, 'projects.view', effectivePerms)) {
                return c.json({ error: 'Forbidden', message: 'Permissão projects.view obrigatória.' }, 403);
            }
        } else if (key.startsWith('private/attachments/') || key.startsWith('private/requests/')) {
            if (!hasPermission(role, 'requests.view', effectivePerms)) {
                return c.json({ error: 'Forbidden', message: 'Permissão requests.view obrigatória.' }, 403);
            }
        } else if (key.startsWith('private/chat/')) {
            if (!hasPermission(role, 'chat.view', effectivePerms)) {
                return c.json({ error: 'Forbidden', message: 'Permissão chat.view obrigatória.' }, 403);
            }
        } else if (key.startsWith('private/contratos/') || key.startsWith('private/documentos/')) {
            if (!hasPermission(role, 'clients.view', effectivePerms) && !hasPermission(role, 'finance.view', effectivePerms)) {
                return c.json({ error: 'Forbidden', message: 'Permissão clients.view ou finance.view obrigatória.' }, 403);
            }
        } else if (role !== 'superadmin' && role !== 'admin') {
            return c.json({ error: 'Forbidden', message: 'Acesso restrito a administradores para este diretório privado.' }, 403);
        }
    }

    if (!c.env.UPLOADS_BUCKET) {
        return c.text('Bucket R2 não configurado no runtime', 500);
    }

    const object = await getFile(c.env.UPLOADS_BUCKET, key);
    if (!object) {
        return c.text('Arquivo não encontrado no armazenamento', 404);
    }

    return streamR2Response(c, object, key);
});

/**
 * Endpoint de upload de arquivos autenticado (pastas sensíveis sempre sob prefixo private/)
 */
uploadRoutes.post('/api/uploads', requireAuth, rateLimit({ keyPrefix: 'api_uploads', maxRequests: 30, windowSeconds: 600 }), async (c) => {
    if (!c.env.UPLOADS_BUCKET) {
        return c.json({ error: 'Bucket R2 não configurado' }, 500);
    }

    try {
        const body = await c.req.parseBody();
        const file = body.file;
        const rawFolder = String(body.folder || 'general').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
        const folder = ALLOWED_UPLOAD_FOLDERS.has(rawFolder) ? rawFolder : 'general';

        if (!(file instanceof File) || file.size === 0) {
            return c.json({ error: 'Nenhum arquivo válido enviado' }, 422);
        }

        // Limite de 25MB para uploads edge
        if (file.size > 25 * 1024 * 1024) {
            return c.json({ error: 'Arquivo excede o limite máximo permitido de 25MB' }, 413);
        }

        // Allowlist estrita de extensões + bloqueio de MIME types ativos (proteção contra Stored XSS)
        const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase().trim() : '';
        const mimeLower = String(file.type || '').toLowerCase();
        if (
            !ext ||
            !ALLOWED_UPLOAD_EXTS.has(ext) ||
            BLOCKED_UPLOAD_MIME_PATTERNS.some((p) => mimeLower.includes(p))
        ) {
            return c.json({ error: 'Tipo de arquivo não permitido por política de segurança.' }, 422);
        }

        const storageFolder = PUBLIC_UPLOAD_FOLDERS.has(folder) ? folder : `private/${folder}`;
        const key = generateStorageKey(storageFolder, file.name);
        const arrayBuffer = await file.arrayBuffer();

        const magicCheck = validateUploadMagicBytes(arrayBuffer, ext);
        if (!magicCheck.valid) {
            return c.json({ error: magicCheck.reason || 'Assinatura de arquivo inválida ou incompatível com a extensão.' }, 422);
        }

        const result = await putFile(c.env.UPLOADS_BUCKET, key, arrayBuffer, {
            contentType: magicCheck.detectedContentType || 'application/octet-stream',
            metadata: {
                originalName: file.name,
                uploadedBy: String(c.get('user')?.id || 'anonymous')
            }
        });

        return c.json({
            ok: true,
            key: result.key,
            url: result.url,
            size: result.size,
            contentType: result.contentType
        }, 201);
    } catch (err: any) {
        console.error('Erro no processamento de upload R2:', err);
        return c.json({ error: 'Erro interno ao realizar upload. Tente novamente.' }, 500);
    }
});
