import type { Context } from 'hono';

export interface StorageUploadResult {
    key: string;
    url: string;
    size: number;
    contentType: string;
    etag?: string;
}

export interface MagicBytesValidationResult {
    valid: boolean;
    reason?: string;
    detectedContentType?: string;
}

const ACTIVE_PAYLOAD_SIGNATURES = [
    '<script',
    '<svg',
    '<!doctype html',
    '<html',
    '<?php',
    '<iframe',
    '<object',
    '<embed'
];

/**
 * Valida a assinatura binária real (magic bytes) de arquivos enviados e bloqueia
 * payloads ativos (HTML/SVG/PHP/executáveis) disfarçados sob extensões permitidas.
 */
export function validateUploadMagicBytes(buf: ArrayBuffer, rawExt: string): MagicBytesValidationResult {
    const bytes = new Uint8Array(buf);
    if (bytes.length === 0) {
        return { valid: false, reason: 'Arquivo vazio.' };
    }

    const headLen = Math.min(bytes.length, 4096);
    let headAscii = '';
    for (let i = 0; i < headLen; i++) {
        headAscii += String.fromCharCode(bytes[i]);
    }
    const headLower = headAscii.toLowerCase();

    for (const sig of ACTIVE_PAYLOAD_SIGNATURES) {
        if (headLower.includes(sig)) {
            return { valid: false, reason: 'Conteúdo ativo/script não permitido no arquivo.' };
        }
    }

    // Bloqueia executáveis nativos (PE/MZ, ELF, Mach-O, shebang)
    const isPeExe = bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a;
    const isElf = bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46;
    const isMachO = bytes.length >= 4 && (
        (bytes[0] === 0xcf && bytes[1] === 0xfa && bytes[2] === 0xed && bytes[3] === 0xfe) ||
        (bytes[0] === 0xfe && bytes[1] === 0xed && bytes[2] === 0xfa && bytes[3] === 0xcf)
    );
    const isShebang = bytes.length >= 2 && bytes[0] === 0x23 && bytes[1] === 0x21;
    if (isPeExe || isElf || isMachO || isShebang) {
        return { valid: false, reason: 'Arquivos executáveis não são permitidos.' };
    }

    const ext = rawExt.toLowerCase().replace(/^\./, '').trim();
    if (!ext) {
        return { valid: false, reason: 'Extensão de arquivo obrigatória.' };
    }

    if (ext === 'pdf') {
        const ok = bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
        return ok
            ? { valid: true, detectedContentType: 'application/pdf' }
            : { valid: false, reason: 'O conteúdo do arquivo não corresponde a um PDF válido.' };
    }

    if (ext === 'png') {
        const ok = bytes.length >= 8 &&
            bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
            bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
        return ok
            ? { valid: true, detectedContentType: 'image/png' }
            : { valid: false, reason: 'O conteúdo do arquivo não corresponde a um PNG válido.' };
    }

    if (ext === 'jpg' || ext === 'jpeg') {
        const ok = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        return ok
            ? { valid: true, detectedContentType: 'image/jpeg' }
            : { valid: false, reason: 'O conteúdo do arquivo não corresponde a um JPEG válido.' };
    }

    if (ext === 'webp') {
        const ok = bytes.length >= 12 &&
            bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
            bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
        return ok
            ? { valid: true, detectedContentType: 'image/webp' }
            : { valid: false, reason: 'O conteúdo do arquivo não corresponde a um WEBP válido.' };
    }

    if (ext === 'gif') {
        const ok = headAscii.startsWith('GIF87a') || headAscii.startsWith('GIF89a');
        return ok
            ? { valid: true, detectedContentType: 'image/gif' }
            : { valid: false, reason: 'O conteúdo do arquivo não corresponde a um GIF válido.' };
    }

    if (ext === 'avif') {
        const ok = bytes.length >= 12 &&
            bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70 &&
            (headAscii.slice(8, 16).includes('avif') || headAscii.slice(8, 16).includes('avis') || headAscii.slice(8, 16).includes('mif1'));
        return ok
            ? { valid: true, detectedContentType: 'image/avif' }
            : { valid: false, reason: 'O conteúdo do arquivo não corresponde a um AVIF válido.' };
    }

    if (ext === 'zip' || ext === 'docx' || ext === 'xlsx' || ext === 'pptx') {
        const ok = bytes.length >= 4 &&
            bytes[0] === 0x50 && bytes[1] === 0x4b &&
            ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06) || (bytes[2] === 0x07 && bytes[3] === 0x08));
        const officeTypes: Record<string, string> = {
            zip: 'application/zip',
            docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        };
        return ok
            ? { valid: true, detectedContentType: officeTypes[ext] || 'application/octet-stream' }
            : { valid: false, reason: `O conteúdo do arquivo não corresponde ao formato ${ext.toUpperCase()} válido.` };
    }

    if (ext === 'doc' || ext === 'xls' || ext === 'ppt') {
        const ok = bytes.length >= 8 &&
            bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0 &&
            bytes[4] === 0xa1 && bytes[5] === 0xb1 && bytes[6] === 0x1a && bytes[7] === 0xe1;
        const legacyOfficeTypes: Record<string, string> = {
            doc: 'application/msword',
            xls: 'application/vnd.ms-excel',
            ppt: 'application/vnd.ms-powerpoint'
        };
        return ok
            ? { valid: true, detectedContentType: legacyOfficeTypes[ext] || 'application/octet-stream' }
            : { valid: false, reason: `O conteúdo do arquivo não corresponde ao formato ${ext.toUpperCase()} válido.` };
    }

    if (ext === 'txt' || ext === 'csv' || ext === 'md' || ext === 'json') {
        for (let i = 0; i < headLen; i++) {
            if (bytes[i] === 0x00) {
                return { valid: false, reason: 'Arquivo de texto contém bytes binários inválidos.' };
            }
        }
        return { valid: true, detectedContentType: ext === 'json' ? 'application/json' : 'text/plain; charset=utf-8' };
    }

    return { valid: false, reason: `Extensão de arquivo não permitida (.${ext}).` };
}

/**
 * Sanitiza e gera uma chave única de arquivo no R2 usando entropia criptográfica
 */
export function generateStorageKey(folder: string, originalName: string): string {
    const cleanFolder = folder.replace(/(^\/+|\/+$)/g, '');
    const cleanName = originalName
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, '_')
        .replace(/_+/g, '_');
    const timestamp = Date.now();
    const randomBytes = new Uint8Array(16);
    crypto.getRandomValues(randomBytes);
    const randomHex = Array.from(randomBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

    return `${cleanFolder}/${timestamp}_${randomHex}_${cleanName}`;
}

/**
 * Salva um buffer ou stream no bucket R2
 */
export async function putFile(
    bucket: R2Bucket,
    key: string,
    data: ArrayBuffer | Uint8Array | ReadableStream,
    options?: {
        contentType?: string;
        metadata?: Record<string, string>;
    }
): Promise<StorageUploadResult> {
    const contentType = options?.contentType || 'application/octet-stream';
    const isPrivate = key.startsWith('private/');

    const obj = await bucket.put(key, data, {
        httpMetadata: {
            contentType,
            cacheControl: isPrivate ? 'private, no-store' : 'public, max-age=31536000, immutable'
        },
        customMetadata: options?.metadata
    });

    return {
        key,
        url: `/uploads/${key}`,
        size: obj ? obj.size : 0,
        contentType,
        etag: obj ? obj.httpEtag : undefined
    };
}

/**
 * Recupera um arquivo do bucket R2
 */
export async function getFile(bucket: R2Bucket, key: string): Promise<R2ObjectBody | null> {
    return await bucket.get(key);
}

/**
 * Remove um arquivo do bucket R2
 */
export async function deleteFile(bucket: R2Bucket, key: string): Promise<void> {
    await bucket.delete(key);
}

const SAFE_INLINE_CONTENT_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/avif',
    'application/pdf'
]);

/**
 * Retorna uma Response HTTP transmitindo o conteúdo do R2 com headers seguros
 */
export function streamR2Response(c: Context, obj: R2ObjectBody, key?: string): Response {
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set('etag', obj.httpEtag);
    headers.set('x-content-type-options', 'nosniff');

    const isPrivate = Boolean(key && key.startsWith('private/'));
    if (isPrivate) {
        headers.set('cache-control', 'private, no-store');
    } else if (!headers.has('cache-control')) {
        headers.set('cache-control', 'public, max-age=86400');
    }

    const normalizedType = (headers.get('content-type') || 'application/octet-stream').split(';')[0].trim().toLowerCase();
    if (!SAFE_INLINE_CONTENT_TYPES.has(normalizedType)) {
        headers.set('content-security-policy', 'sandbox');
        if (!headers.has('content-disposition')) {
            headers.set('content-disposition', 'attachment');
        }
    }

    return c.body(obj.body, 200, Object.fromEntries(headers.entries()));
}
