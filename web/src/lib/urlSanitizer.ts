/**
 * Defense-in-depth URL query scrubber (v6.3.3).
 * Strips sensitive PII/birth parameters (case-insensitively) from URLs while preserving
 * non-PII routing and attribution params (`chart`, `archetype`, `utm_*`, etc.).
 */

const SENSITIVE_PARAM_KEY_RE =
  /^(birth_?date|birth_?time|dob|date|time|d|t|email|sig|token)$/i;
const EMAIL_VALUE_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const ISO_DATE_VALUE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isSensitiveQueryParam(key: string, value: string): boolean {
  if (SENSITIVE_PARAM_KEY_RE.test(key.trim())) return true;
  const trimmedVal = value.trim();
  if (EMAIL_VALUE_RE.test(trimmedVal) || ISO_DATE_VALUE_RE.test(trimmedVal)) return true;
  return false;
}

/**
 * Strips sensitive query parameters from an absolute or relative URL string.
 * Preserves harmless parameters such as `chart`, `archetype`, and `utm_*`.
 */
export function sanitizeUrlString(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  const isRelative = rawUrl.startsWith('/') && !rawUrl.startsWith('//');
  try {
    const u = new URL(rawUrl, 'https://wuxing.life');
    const keysToDelete: string[] = [];
    u.searchParams.forEach((value, key) => {
      if (isSensitiveQueryParam(key, value)) {
        keysToDelete.push(key);
      }
    });
    if (keysToDelete.length === 0) return rawUrl;
    for (const key of keysToDelete) {
      u.searchParams.delete(key);
    }
    return isRelative ? `${u.pathname}${u.search}${u.hash}` : u.toString();
  } catch {
    return rawUrl;
  }
}
