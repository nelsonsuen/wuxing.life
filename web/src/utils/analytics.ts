/**
 * Privacy-friendly Plausible analytics wrapper.
 * Safely no-ops if blocked, offline, or running in local dev without network.
 */
export type AnalyticsEventName =
  | 'birthday_submit'
  | 'wallpaper_download'
  | 'email_subscribe';

declare global {
  interface Window {
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, string | number | boolean> }
    ) => void;
  }
}

export function trackEvent(
  name: AnalyticsEventName,
  props?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.plausible === 'function') {
      window.plausible(name, props ? { props } : undefined);
    }
  } catch {
    // Never interrupt UX if analytics is blocked
  }
}
