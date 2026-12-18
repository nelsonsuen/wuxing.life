import {
  upsertBrevoContactAndSendReading,
  type SourceForm,
} from '../src/lib/brevo.js';
import { sanitizeFourPillars } from '../src/lib/unsubscribeToken.js';
import type { FiveElement } from '../src/utils/baziCalculator.js';

/**
 * Vercel Serverless Function: POST /api/subscribe (v6.1 Brevo v3 REST Pipeline)
 *
 * Defenses built in:
 *   1. Honeypot field (`companyUrl`) — silently discards bot submissions with 200 OK.
 *   2. Per-IP sliding-window rate limiting (6 requests / 10 minutes / IP) returning 429 + Retry-After.
 *   3. Strict input validation & sanitization (email, optional birthDate/time, 5-element breakdown, timezone).
 *   4. Missing-env guardrail — returns clean 503 JSON if BREVO_API_KEY / BREVO_LIST_ID are unset.
 */

const VALID_ELEMENTS = new Set<FiveElement>(['Wood', 'Fire', 'Earth', 'Metal', 'Water']);
const VALID_STEMS = new Set(['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']);
const VALID_SOURCE_FORMS = new Set<SourceForm>(['hero_reading', 'solar_letter', 'objects_waitlist']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const SLUG_RE = /^[a-z0-9-]{1,64}$/;

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 6;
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

function parseElement(val: unknown): FiveElement | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  const normalized = (trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()) as FiveElement;
  return VALID_ELEMENTS.has(normalized) ? normalized : undefined;
}

function parseSourceForm(rawSourceForm: unknown, rawLegacySource: unknown): SourceForm | undefined {
  if (typeof rawSourceForm === 'string') {
    const clean = rawSourceForm.trim().toLowerCase() as SourceForm;
    if (VALID_SOURCE_FORMS.has(clean)) return clean;
  }
  if (typeof rawLegacySource === 'string') {
    const legacy = rawLegacySource.trim().toLowerCase();
    if (legacy === 'hero-reading' || legacy === 'hero_reading') return 'hero_reading';
    if (legacy.includes('objects') || legacy.includes('waitlist')) return 'objects_waitlist';
    if (legacy.includes('solar') || legacy.includes('letter') || legacy.includes('philosophy')) {
      return 'solar_letter';
    }
  }
  return undefined;
}

function parseInterestObjects(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const normalized = item
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s&-]/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, 48);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      cleaned.push(normalized);
    }
    if (cleaned.length >= 8) break;
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function clampPct(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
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

  let body: Record<string, unknown> = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {});
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
  }

  // 1. Hidden honeypot check -> silent 200 discard for bots
  const honeypot = typeof body.companyUrl === 'string' ? body.companyUrl.trim() : '';
  if (honeypot.length > 0) {
    return res.status(200).json({
      ok: true,
      status: 'sent',
      message: 'Your reading is on its way. Check your inbox (or Promotions tab).',
    });
  }

  // 2. Per-IP sliding-window rate limit
  const ip = getClientIp(req);
  const { limited, retryAfterSec } = isRateLimited(ip);
  if (limited) {
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: 'Too many requests from this IP. Please try again in a few minutes.',
    });
  }

  // 3. Validate email
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }

  // 4. Parse optional structured chart payload
  const birthDate =
    typeof body.birthDate === 'string' && DATE_RE.test(body.birthDate.trim())
      ? body.birthDate.trim()
      : undefined;
  const birthTime =
    typeof body.birthTime === 'string' && TIME_RE.test(body.birthTime.trim())
      ? body.birthTime.trim()
      : undefined;
  const archetypeName =
    typeof body.archetypeName === 'string' && body.archetypeName.trim()
      ? body.archetypeName.trim().slice(0, 64)
      : undefined;
  const chartSlug =
    typeof body.chartSlug === 'string' && SLUG_RE.test(body.chartSlug.trim().toLowerCase())
      ? body.chartSlug.trim().toLowerCase()
      : undefined;
  const wallpaperSlug =
    typeof body.wallpaperSlug === 'string' && SLUG_RE.test(body.wallpaperSlug.trim().toLowerCase())
      ? body.wallpaperSlug.trim().toLowerCase()
      : undefined;

  const primaryElement = parseElement(body.primaryElement ?? body.dominantElement);
  const secondaryElement = parseElement(body.secondaryElement);
  const missingElement = parseElement(body.missingElement ?? body.lowestElement);
  const dayMasterStem =
    typeof body.dayMasterStem === 'string' && VALID_STEMS.has(body.dayMasterStem.trim())
      ? body.dayMasterStem.trim()
      : undefined;
  const dayMasterPolarity =
    body.dayMasterPolarity === 'Yang' || body.dayMasterPolarity === 'Yin'
      ? body.dayMasterPolarity
      : undefined;
  const fourPillars = sanitizeFourPillars(body.fourPillars);

  let elementPercentages:
    | { wood: number; fire: number; earth: number; metal: number; water: number }
    | undefined;
  if (body.elementPercentages && typeof body.elementPercentages === 'object') {
    const ep = body.elementPercentages as Record<string, unknown>;
    elementPercentages = {
      wood: clampPct(ep.wood ?? ep.Wood),
      fire: clampPct(ep.fire ?? ep.Fire),
      earth: clampPct(ep.earth ?? ep.Earth),
      metal: clampPct(ep.metal ?? ep.Metal),
      water: clampPct(ep.water ?? ep.Water),
    };
  }

  const sourceForm = parseSourceForm(body.sourceForm, body.source);
  const interestObjects = parseInterestObjects(body.interestObjects);

  const visitorTimezone =
    typeof body.visitorTimezone === 'string' && body.visitorTimezone.trim()
      ? body.visitorTimezone.trim().slice(0, 64)
      : undefined;

  // 5. Execute Brevo v3 contact upsert + conditional Email 0 transactional reading
  try {
    const result = await upsertBrevoContactAndSendReading({
      email,
      sourceForm,
      interestObjects,
      birthDate,
      birthTime,
      archetypeName,
      chartSlug,
      wallpaperSlug,
      primaryElement,
      secondaryElement,
      missingElement,
      dayMasterStem,
      dayMasterPolarity,
      fourPillars,
      elementPercentages,
      visitorTimezone,
    });

    if (!result.ok) {
      const code = result.status === 'misconfigured' ? 503 : 502;
      return res.status(code).json({
        ok: false,
        status: result.status,
        error: result.message,
      });
    }

    return res.status(200).json({
      ok: true,
      provider: 'brevo',
      status: result.status,
      contactUpserted: result.contactUpserted,
      contactHttpStatus: result.contactHttpStatus,
      emailSent: result.emailSent,
      emailHttpStatus: result.emailHttpStatus,
      messageId: result.messageId,
      message: result.message,
    });
  } catch {
    return res.status(502).json({
      ok: false,
      error: 'Unable to reach our email service right now. Please try again shortly.',
    });
  }
}
