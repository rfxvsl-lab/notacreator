import { createHmac, timingSafeEqual } from 'crypto';

const EMBED_OWNER_PURPOSE = 'embed-owner-v1';
const EMBED_DOC_PURPOSE = 'embed-doc-v1';

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    console.warn(
      '[QuickNota Security] AUTH_SECRET is missing or too short; set AUTH_SECRET in production environment.'
    );
  }
  return 'quicknota-local-dev-secret-do-not-use-in-prod';
}

function hmacSign(purpose: string, payload: string): string {
  return createHmac('sha256', getSigningSecret())
    .update(`${purpose}:${payload}`)
    .digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Signs a userId into an opaque HMAC embed token for safe use in public iframe URLs.
 * Format: base64url(userId).signature
 */
export function signEmbedOwnerToken(userId: string): string {
  const encoded = Buffer.from(userId, 'utf8').toString('base64url');
  const sig = hmacSign(EMBED_OWNER_PURPOSE, encoded);
  return `${encoded}.${sig}`;
}

/**
 * Verifies an embed owner token and returns the authenticated userId if valid, else null.
 */
export function verifyEmbedOwnerToken(token?: string | null): string | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = hmacSign(EMBED_OWNER_PURPOSE, encoded);
  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const userId = Buffer.from(encoded, 'base64url').toString('utf8');
    return userId.length > 0 && userId.length <= 128 ? userId : null;
  } catch {
    return null;
  }
}

/**
 * Signs an edit token scoped to a single embed document ID so "Edit Kembali" can safely upsert.
 */
export function signEmbedDocToken(docId: string, ownerId: string): string {
  return hmacSign(EMBED_DOC_PURPOSE, `${docId}:${ownerId}`);
}

export function verifyEmbedDocToken(
  docId: string,
  ownerId: string,
  token?: string | null
): boolean {
  if (!docId || !ownerId || !token || typeof token !== 'string') return false;
  const expected = signEmbedDocToken(docId, ownerId);
  return safeEqual(token, expected);
}
