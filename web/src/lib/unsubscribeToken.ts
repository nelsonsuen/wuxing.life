import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FALLBACK_MAILTO_UNSUBSCRIBE = 'mailto:hello@wuxing.life?subject=Unsubscribe';

export function normalizeUnsubscribeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidUnsubscribeEmail(email: string): boolean {
  const clean = normalizeUnsubscribeEmail(email);
  return clean.length > 0 && clean.length <= 254 && EMAIL_RE.test(clean);
}

function deriveEncryptionKey(secret: string): Buffer {
  return createHash('sha256').update(`wuxing-unsub-v2:${secret}`).digest();
}

/**
 * Legacy hex HMAC-SHA256 signature (kept for backward compatibility with already-sent v6.3.2 links).
 */
export function signUnsubscribeEmail(email: string, secret: string): string {
  const normalized = normalizeUnsubscribeEmail(email);
  return createHmac('sha256', secret).update(`unsubscribe:${normalized}`).digest('hex');
}

/**
 * Constant-time verification of a legacy HMAC-SHA256 unsubscribe signature.
 * Fails closed whenever secret, email, or signature is missing or malformed.
 */
export function verifyUnsubscribeSignature(
  email: string,
  sig: string,
  secret: string
): boolean {
  const trimmedSecret = secret?.trim() || '';
  const trimmedSig = sig?.trim().toLowerCase() || '';
  if (!trimmedSecret || !isValidUnsubscribeEmail(email)) return false;
  if (!/^[a-f0-9]{64}$/.test(trimmedSig)) return false;

  const expected = signUnsubscribeEmail(email, trimmedSecret);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(trimmedSig, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Creates an opaque, authenticated (AES-256-GCM) unsubscribe token so raw plaintext email
 * never appears in query strings, server logs, browser history, or Referer headers.
 * Format: `v2.<iv_b64url>.<ciphertext_b64url>.<authTag_b64url>`
 */
export function createOpaqueUnsubscribeToken(email: string, secret: string): string {
  const normalized = normalizeUnsubscribeEmail(email);
  const key = deriveEncryptionKey(secret.trim());
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(normalized, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v2.${iv.toString('base64url')}.${ciphertext.toString('base64url')}.${tag.toString('base64url')}`;
}

/**
 * Verifies and decrypts an opaque `v2` unsubscribe token. Fails closed on any tampering.
 */
export function verifyOpaqueUnsubscribeToken(token: string, secret: string): string | null {
  const trimmedSecret = secret?.trim() || '';
  const trimmedToken = token?.trim() || '';
  if (!trimmedSecret || !trimmedToken) return null;

  const parts = trimmedToken.split('.');
  if (parts.length !== 4 || parts[0] !== 'v2') return null;

  try {
    const iv = Buffer.from(parts[1]!, 'base64url');
    const ciphertext = Buffer.from(parts[2]!, 'base64url');
    const tag = Buffer.from(parts[3]!, 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) return null;

    const key = deriveEncryptionKey(trimmedSecret);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return isValidUnsubscribeEmail(decrypted) ? normalizeUnsubscribeEmail(decrypted) : null;
  } catch {
    return null;
  }
}

/**
 * Builds the signed HTTPS unsubscribe URL using an opaque authenticated token (zero plaintext email
 * in the URL) when UNSUBSCRIBE_SECRET is configured, or falls back to mailto: unsubscribe.
 */
export function buildUnsubscribeUrl(
  siteUrl: string,
  email: string,
  secret?: string
): { url: string; isSigned: boolean } {
  const trimmedSecret = secret?.trim() || '';
  if (!trimmedSecret || !isValidUnsubscribeEmail(email)) {
    return { url: FALLBACK_MAILTO_UNSUBSCRIBE, isSigned: false };
  }
  const baseUrl = siteUrl.replace(/\/+$/, '');
  const token = createOpaqueUnsubscribeToken(email, trimmedSecret);
  const qs = new URLSearchParams({ token });
  return {
    url: `${baseUrl}/api/unsubscribe?${qs.toString()}`,
    isSigned: true,
  };
}

/**
 * Sanitizes a formatted Four Pillars (or 3-pillar) Hanzi string such as `庚午 · 己丑 · 癸巳 · 庚申`.
 * Returns undefined if empty or containing unexpected characters.
 */
const FOUR_PILLARS_RE = /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥](?:\s*·\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]){2,3}$/;

export function sanitizeFourPillars(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().slice(0, 32);
  if (!FOUR_PILLARS_RE.test(trimmed)) return undefined;
  return trimmed
    .split('·')
    .map((part) => part.trim())
    .join(' · ');
}
