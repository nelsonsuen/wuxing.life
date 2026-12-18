import { useState, type SyntheticEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { SITE } from '@/config/site';
import { trackEvent } from '@/lib/analytics';

interface WaitlistFormProps {
  source: string;
  elementTag?: string;
  heading?: string;
  subcopy?: string;
  buttonText?: string;
  compact?: boolean;
}

const CONSENT_TEXT_VERSION = '2026-12-v1';

export default function WaitlistForm({
  source,
  elementTag = 'General',
  heading,
  subcopy,
  buttonText = 'Subscribe',
  compact = false,
}: WaitlistFormProps) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatusMsg('Please enter a valid email address.');
      setStatus('error');
      return;
    }
    if (!consent) {
      setStatusMsg('Please check the consent box before subscribing.');
      setStatus('error');
      return;
    }

    setStatus('submitting');
    setStatusMsg('');

    const sourceForm =
      source.includes('objects') || source.startsWith('calculator-')
        ? 'objects_waitlist'
        : 'solar_letter';
    const payload = {
      email: trimmed,
      elementTag,
      sourceForm,
      source,
      consentGiven: true,
      consentTimestamp: new Date().toISOString(),
      consentTextVersion: CONSENT_TEXT_VERSION,
      companyUrl: honeypot,
    };

    try {
      const endpoint = SITE.waitlistEndpoint || '/api/subscribe';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Submission failed');
      }
      if (sourceForm === 'objects_waitlist') {
        trackEvent('waitlist_joined', { source_form: 'objects_waitlist' });
      } else {
        trackEvent('newsletter_subscribed', { source_form: 'solar_letter' });
      }
      setStatusMsg(
        data.message || 'Check your inbox to confirm your subscription (double opt-in).'
      );
      setStatus('success');
      setEmail('');
      setConsent(false);
    } catch (err) {
      setStatusMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Something went wrong. Please try again in a moment.'
      );
      setStatus('error');
    }
  }

  return (
    <div className={compact ? '' : 'border border-[#DCD6C9] bg-[#FAF8F3] p-6 md:p-8'}>
      {heading && (
        <h3 className="font-serif text-2xl font-medium text-[#24262B]">{heading}</h3>
      )}
      {subcopy && (
        <p className="mt-2 text-sm leading-relaxed text-[#676A70]">{subcopy}</p>
      )}

      {status === 'success' ? (
        <div
          role="status"
          className="mt-4 flex items-center gap-3 border border-[#3D6B4F]/40 bg-[#ECF2EC] px-4 py-3 text-sm text-[#2D523B]"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} data-clarity-mask="true" className={`mt-4 space-y-3 ${compact ? '' : 'max-w-xl'}`} noValidate>
          <div className="sr-only" aria-hidden="true" data-nosnippet="">
            <label htmlFor={`wl-company-${source}`}>Website</label>
            <input
              id={`wl-company-${source}`}
              type="text"
              name="companyUrl"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor={`wl-email-${source}`} className="sr-only">
              Email address
            </label>
            <input
              id={`wl-email-${source}`}
              type="email"
              required
              data-clarity-mask="true"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full flex-1 border border-[#CFC8B9] bg-white px-4 text-sm text-[#24262B] placeholder:text-[#76787E] focus:border-[#24262B] focus:outline-none"
            />
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 border border-[#24262B] bg-[#24262B] px-5 font-mono text-[11px] font-medium tracking-[0.14em] text-[#F6F3EC] uppercase transition hover:border-[#B84233] hover:bg-[#B84233] disabled:opacity-60"
            >
              <span>{status === 'submitting' ? 'Saving...' : buttonText}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#575A60]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              required
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#24262B]"
            />
            <span>
              I agree to receive seasonal notes by email. Unsubscribe anytime; never shared.{' '}
              <a href="/privacy" className="underline underline-offset-2 hover:text-[#24262B]">
                Privacy
              </a>
              .
            </span>
          </label>

          {status === 'error' && statusMsg && (
            <p role="alert" className="font-mono text-xs text-[#9E392B]">
              {statusMsg}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
