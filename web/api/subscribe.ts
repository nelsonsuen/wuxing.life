import {
  subscribe,
  CONSENT_TEXT_VERSION,
  type SubscriptionSource,
} from '../src/lib/emailProvider.js';

/**
 * Vercel Serverless Function: POST /api/subscribe
 *
 * Defenses built in:
 *   1. Honeypot field (`companyUrl`) — silently discards bot submissions without revealing rejection.
 *   2. Per-IP sliding-window rate limiting (5 requests / 10 minutes / IP) returning 429 + Retry-After.
 *   3. Strict consent gate (`consentGiven === true`, `consentTimestamp`, `consentTextVersion`).
 *   4. Pluggable server-side email adapter (API keys live strictly in Vercel env vars / .env.local).
 */

const ALLOWED_SOURCES = new Set<SubscriptionSource>([
  'solar-term-letter',
  'objects-waitlist',
  'hero-reading',
  'philosophy-page',
  'calculator-page',
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Sliding-window in-memory IP limiter (protects warm function instances at zero cost;
// complement with Vercel WAF Rate Limit rule in dashboard when traffic scales)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();
  const prev = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    ipHits.set(ip, prev);
    return { limited: true, retryAfterSec };
  }
  prev.push(now);
  ipHits.set(ip, prev);
  // Prevent unbounded growth on long-lived warm lambdas
  if (ipHits.size > 2000) {
    for (const [key, list] of ipHits) {
      if (!list.some((ts) => now - ts < RATE_WINDOW_MS)) ipHits.delete(key);
    }
  }
  return { limited: false, retryAfterSec: 0 };
}

function getClientIp(req: { headers?: Record<string, string | string[] | undefined> }): string {
  const xff = req.headers?.['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  if (Array.isArray(xff) && xff[0]) return xff[0].split(',')[0].trim();
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return 'unknown';
}

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown> | string;
}

interface VercelRes {
  status(code: number): VercelRes;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  // 1. Parse JSON body safely
  let body: Record<string, unknown> = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {});
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
  }

  // 2. Honeypot trap (bots often fill hidden company/website inputs) -> silent 200 discard
  const honeypot = typeof body.companyUrl === 'string' ? body.companyUrl.trim() : '';
  if (honeypot.length > 0) {
    return res.status(200).json({
      ok: true,
      status: 'pending_confirmation',
      message: 'Please check your inbox to confirm your subscription.',
    });
  }

  // 3. Per-IP rate limit
  const ip = getClientIp(req);
  const { limited, retryAfterSec } = isRateLimited(ip);
  if (limited) {
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: 'Too many requests from this IP. Please try again in a few minutes.',
    });
  }

  // 4. Validate email, source, and explicit consent
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }

  if (body.consentGiven !== true) {
    return res.status(400).json({
      ok: false,
      error: 'Explicit email consent is required before subscribing.',
    });
  }

  const rawSource = typeof body.source === 'string' ? body.source : 'solar-term-letter';
  const source: SubscriptionSource = ALLOWED_SOURCES.has(rawSource as SubscriptionSource)
    ? (rawSource as SubscriptionSource)
    : 'solar-term-letter';

  const consentTimestamp =
    typeof body.consentTimestamp === 'string' && !Number.isNaN(Date.parse(body.consentTimestamp))
      ? new Date(body.consentTimestamp).toISOString()
      : new Date().toISOString();

  const consentTextVersion =
    typeof body.consentTextVersion === 'string' && body.consentTextVersion.trim()
      ? body.consentTextVersion.trim().slice(0, 32)
      : CONSENT_TEXT_VERSION;

  // 5. Dispatch through pluggable email provider adapter
  try {
    const result = await subscribe(email, source, consentTimestamp, consentTextVersion);
    if (!result.ok) {
      const code = result.status === 'misconfigured' ? 503 : 502;
      return res.status(code).json({
        ok: false,
        provider: result.provider,
        status: result.status,
        error: result.message,
      });
    }

    return res.status(200).json({
      ok: true,
      provider: result.provider,
      status: result.status,
      source,
      consentTimestamp,
      consentTextVersion,
      message: result.message,
    });
  } catch {
    return res.status(502).json({
      ok: false,
      error: 'Unable to reach email service right now. Please try again shortly.',
    });
  }
}
