import { inject as injectVercelAnalytics } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { sanitizeUrlString } from '@/lib/urlSanitizer';

/**
 * Unified Privacy-First Analytics Wrapper for wuxing.life (v6.2)
 *
 * Architecture:
 * - Cookieless baseline: @vercel/analytics + @vercel/speed-insights (CWV for 25 WebP plates)
 * - GA4 with Google Consent Mode v2 (defaults to denied; upgrades analytics_storage on Accept)
 * - Microsoft Clarity (strictly lazy-loaded ONLY after explicit analytics consent)
 * - Single typed funnel interface so Meta Pixel / Klaviyo can be added here later with zero UI churn
 * - Defense-in-depth PII scrubber: strips email, birthDate, birthTime, or raw PII patterns
 */

export const CONSENT_STORAGE_KEY = 'wuxing_consent_v1';
export type ConsentState = 'granted' | 'denied' | null;

export interface FunnelEventMap {
  blueprint_generated: {
    archetype_name: string;
    wallpaper_slug: string;
    primary_element: string;
    secondary_element: string;
    missing_element: string;
    has_birth_time: boolean;
  };
  wallpaper_downloaded: {
    mode: 'live' | 'personal';
    archetype_name: string;
    wallpaper_slug: string;
  };
  totem_shared: {
    mode: 'live' | 'personal';
    archetype_name: string;
    share_method: 'native_share' | 'copy_link';
  };
  reading_requested: {
    archetype_name: string;
    primary_element: string;
    missing_element: string;
    status: 'success' | 'error';
  };
  blueprint_edited: {
    archetype_name: string;
  };
  reset_to_live: {
    archetype_name: string;
  };
  archetype_guide_clicked: {
    archetype_name: string;
    destination: string;
  };
  newsletter_subscribed: {
    source_form: string;
  };
  waitlist_joined: {
    source_form: string;
    interest_count?: number;
    interests?: string;
  };
}

export type FunnelEventName = keyof FunnelEventMap;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    __WUXING_CLARITY_LOADED__?: boolean;
    __WUXING_GA_LOADED__?: boolean;
    __WUXING_VERCEL_TELEMETRY__?: boolean;
    __WUXING_LAST_PAGE_PATH__?: string;
    __WUXING_ANALYTICS_NAV_BOUND__?: boolean;
    __WUXING_ANALYTICS_DEBUG__?: boolean;
  }
}

const PII_KEY_RE = /(email|birth_?date|birth_?time|dob|phone|address|password|token)/i;
const SAFE_KEY_ALLOWLIST = new Set(['has_birth_time', 'archetype_name']);
const EMAIL_VALUE_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const ISO_DATE_VALUE_RE = /\b\d{4}-\d{2}-\d{2}\b/;

function getPublicEnv(): {
  gaId: string;
  clarityId: string;
  debug: boolean;
} {
  const gaId = (import.meta.env.PUBLIC_GA_MEASUREMENT_ID || '').trim();
  const clarityId = (import.meta.env.PUBLIC_CLARITY_PROJECT_ID || '').trim();
  const buildDebug = String(import.meta.env.PUBLIC_ANALYTICS_DEBUG || '').toLowerCase() === 'true';
  const runtimeDebug = typeof window !== 'undefined' && Boolean(window.__WUXING_ANALYTICS_DEBUG__);
  return { gaId, clarityId, debug: buildDebug || runtimeDebug };
}

export function isLocalhostHost(): boolean {
  if (typeof window === 'undefined') return true;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
}

export function isAnalyticsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const { gaId, clarityId, debug } = getPublicEnv();
  if (!gaId && !clarityId) return false;
  if (isLocalhostHost() && !debug) return false;
  return true;
}

export function getStoredConsent(): ConsentState {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'granted' || val === 'denied') return val;
  } catch {
    // Storage unavailable (private mode / blocked)
  }
  return null;
}

/**
 * Defense-in-depth scrubber ensuring no PII (emails, raw birth dates/times) ever reaches GA4 or Clarity.
 */
function sanitizeParams(
  params: Record<string, string | number | boolean | undefined>
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    if (!SAFE_KEY_ALLOWLIST.has(k) && PII_KEY_RE.test(k)) continue;
    if (typeof v === 'string') {
      if (EMAIL_VALUE_RE.test(v) || ISO_DATE_VALUE_RE.test(v.trim())) continue;
      clean[k] = v.slice(0, 120);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      clean[k] = v;
    }
  }
  return clean;
}

/**
 * Lazy-loads Microsoft Clarity strictly AFTER explicit analytics consent is granted.
 */
export function loadClarityIfConsented(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const { clarityId, debug } = getPublicEnv();
  if (!clarityId) return;
  if (isLocalhostHost() && !debug) return;
  if (getStoredConsent() !== 'granted') return;
  if (window.__WUXING_CLARITY_LOADED__) return;

  window.__WUXING_CLARITY_LOADED__ = true;
  try {
    const c = window as unknown as Record<string, unknown>;
    if (typeof c.clarity !== 'function') {
      const fn = function (...args: unknown[]) {
        ((fn as unknown as { q: unknown[] }).q = (fn as unknown as { q?: unknown[] }).q || []).push(
          args
        );
      };
      c.clarity = fn;
    }
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
    const first = document.getElementsByTagName('script')[0];
    if (first?.parentNode) {
      first.parentNode.insertBefore(script, first);
    } else {
      document.head.appendChild(script);
    }
  } catch {
    // Non-blocking if script injection fails
  }
}

export function grantAnalyticsConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, 'granted');
  } catch {
    // Ignore storage errors
  }

  const { gaId, debug } = getPublicEnv();
  if ((!isLocalhostHost() || debug) && gaId && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }

  loadClarityIfConsented();
}

export function declineAnalyticsConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, 'denied');
  } catch {
    // Ignore storage errors
  }

  const { gaId, debug } = getPublicEnv();
  if ((!isLocalhostHost() || debug) && gaId && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
}

/**
 * Typed custom funnel event dispatcher.
 * Safely no-ops on localhost (unless PUBLIC_ANALYTICS_DEBUG=true) or when GA4 is unset.
 */
export function trackEvent<K extends FunnelEventName>(
  eventName: K,
  params: FunnelEventMap[K]
): void {
  if (typeof window === 'undefined') return;
  const { gaId, debug } = getPublicEnv();
  if (isLocalhostHost() && !debug) return;

  const safeParams = sanitizeParams(params as Record<string, string | number | boolean>);

  try {
    if ((gaId || debug) && typeof window.gtag === 'function') {
      window.gtag('event', eventName, {
        ...safeParams,
        transport_type: 'beacon',
      });
    }
    if (window.__WUXING_CLARITY_LOADED__ && typeof window.clarity === 'function') {
      window.clarity('event', eventName);
    }
  } catch {
    // Never interrupt UX if analytics is blocked
  }
}

/**
 * Tracks virtual GA4 page_view on Astro View Transitions (`astro:page-load`)
 * without double-firing on the initial document load.
 */
export function initAnalyticsNavigation(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__WUXING_ANALYTICS_NAV_BOUND__) return;
  window.__WUXING_ANALYTICS_NAV_BOUND__ = true;

  const currentPath = () =>
    sanitizeUrlString(`${window.location.pathname}${window.location.search}`);
  window.__WUXING_LAST_PAGE_PATH__ = currentPath();

  document.addEventListener('astro:page-load', () => {
    const nextPath = currentPath();
    if (nextPath === window.__WUXING_LAST_PAGE_PATH__) return;
    window.__WUXING_LAST_PAGE_PATH__ = nextPath;

    const { gaId, debug } = getPublicEnv();
    if (isLocalhostHost() && !debug) return;
    if ((gaId || debug) && typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: nextPath,
        page_location: sanitizeUrlString(window.location.href),
        page_referrer: sanitizeUrlString(document.referrer),
        page_title: document.title,
      });
    }
  });
}

/**
 * Initializes cookieless Vercel Analytics + Speed Insights once per browser session,
 * with `beforeSend` URL scrubbing so sensitive query params never reach Vercel telemetry.
 */
export function initVercelTelemetry(): void {
  if (typeof window === 'undefined') return;
  if (window.__WUXING_VERCEL_TELEMETRY__) return;
  if (isLocalhostHost()) return;
  window.__WUXING_VERCEL_TELEMETRY__ = true;

  try {
    injectVercelAnalytics({
      mode: 'production',
      beforeSend: (event) => ({
        ...event,
        url: sanitizeUrlString(event.url),
      }),
    });
    injectSpeedInsights({
      beforeSend: (event) => ({
        ...event,
        url: sanitizeUrlString(event.url),
      }),
    });
  } catch {
    // Gracefully ignore if blocked by adblockers
  }
}
