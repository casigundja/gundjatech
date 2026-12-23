import { bufferToBase64Url, base64UrlToBuffer, timingSafeEqual } from './crypto';

const PBKDF2_ITERATIONS = 600_000;
const MIN_ACCEPTABLE_ITERATIONS = 100_000; // Teto nativo do Cloudflare Workers Web Crypto
const PBKDF2_KEYLEN = 32;

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export interface PasswordPolicyResult {
    valid: boolean;
    message?: string;
}

/**
 * Política unificada de senha forte (cadastro, redefinição, conta e painel admin).
 * Exige 8 a 128 caracteres, combinando pelo menos uma letra e um número.
 */
export function validatePasswordPolicy(password: string): PasswordPolicyResult {
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
        return {
            valid: false,
            message: `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres, contendo letras e números.`
        };
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
        return {
            valid: false,
            message: `A senha deve ter no máximo ${MAX_PASSWORD_LENGTH} caracteres.`
        };
    }
    if (!/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
        return {
            valid: false,
            message: 'A senha deve conter pelo menos uma letra e um número.'
        };
    }
    return { valid: true };
}

/**
 * Hash de senha seguro com PBKDF2-SHA256 usando Web Crypto API.
 * Formato persistido: pbkdf2_sha256$iterations$salt$hash
 */
export async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    const saltB64 = bufferToBase64Url(saltBytes);

    const baseKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
    );

    let iterationsUsed = PBKDF2_ITERATIONS;
    let derivedBits: ArrayBuffer;
    try {
        derivedBits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt: saltBytes as unknown as ArrayBuffer,
                iterations: iterationsUsed,
                hash: 'SHA-256'
            },
            baseKey,
            PBKDF2_KEYLEN * 8
        );
    } catch {
        iterationsUsed = 100_000;
        derivedBits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt: saltBytes as unknown as ArrayBuffer,
                iterations: iterationsUsed,
                hash: 'SHA-256'
            },
            baseKey,
            PBKDF2_KEYLEN * 8
        );
    }

    const hashB64 = bufferToBase64Url(derivedBits);
    return `pbkdf2_sha256$${iterationsUsed}$${saltB64}$${hashB64}`;
}

/**
 * Verifica se a senha em texto plano confere com o hash armazenado.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<{ valid: boolean; needsRehash: boolean }> {
    if (!storedHash) {
        return { valid: false, needsRehash: false };
    }

    // Se for formato PBKDF2
    if (storedHash.startsWith('pbkdf2_sha256$')) {
        const parts = storedHash.split('$');
        if (parts.length !== 4) {
            return { valid: false, needsRehash: false };
        }

        const iterations = parseInt(parts[1], 10);
        if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 1_000_000) {
            return { valid: false, needsRehash: false };
        }

        try {
            const saltBytes = base64UrlToBuffer(parts[2]);
            const expectedHash = parts[3];

            const encoder = new TextEncoder();
            const baseKey = await crypto.subtle.importKey(
                'raw',
                encoder.encode(password),
                { name: 'PBKDF2' },
                false,
                ['deriveBits']
            );

            const derivedBits = await crypto.subtle.deriveBits(
                {
                    name: 'PBKDF2',
                    salt: saltBytes as unknown as ArrayBuffer,
                    iterations: iterations,
                    hash: 'SHA-256'
                },
                baseKey,
                PBKDF2_KEYLEN * 8
            );

            const computedHash = bufferToBase64Url(derivedBits);
            const valid = timingSafeEqual(computedHash, expectedHash);
            // Evita rehash infinito no Cloudflare Workers (que limita PBKDF2 a 100.000 iterações)
            const needsRehash = iterations < MIN_ACCEPTABLE_ITERATIONS;

            return { valid, needsRehash };
        } catch {
            return { valid: false, needsRehash: false };
        }
    }

    // Se for hash antigo Bcrypt do Laravel ($2y$ ou $2a$)
    // Pode ser validado através de fallback seguro ou sinalizado para redefinição
    return { valid: false, needsRehash: true };
}
