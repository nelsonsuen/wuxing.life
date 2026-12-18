import { createHmac, timingSafeEqual } from 'node:crypto';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FALLBACK_MAILTO_UNSUBSCRIBE = 'mailto:hello@wuxing.life?subject=Unsubscribe';

export function normalizeUnsubscribeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidUnsubscribeEmail(email: string): boolean {
  const clean = normalizeUnsubscribeEmail(email);
  return clean.length > 0 && clean.length <= 254 && EMAIL_RE.test(clean);
}

/**
 * Computes a hex HMAC-SHA256 signature for an unsubscribe link.
 */
export function signUnsubscribeEmail(email: string, secret: string): string {
  const normalized = normalizeUnsubscribeEmail(email);
  return createHmac('sha256', secret).update(`unsubscribe:${normalized}`).digest('hex');
}

/**
 * Constant-time verification of an HMAC-SHA256 unsubscribe signature.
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
 * Builds the signed HTTPS unsubscribe URL when UNSUBSCRIBE_SECRET is configured,
 * or falls back cleanly to a mailto: unsubscribe link so Email 0 never ships a broken URL.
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
  const normalized = normalizeUnsubscribeEmail(email);
  const sig = signUnsubscribeEmail(normalized, trimmedSecret);
  const qs = new URLSearchParams({ email: normalized, sig });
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
