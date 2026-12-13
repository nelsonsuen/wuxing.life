/**
 * Pluggable Email Subscription Adapter Layer (Single-file abstraction, zero vendor lock-in).
 *
 * Unified interface:
 *   subscribe(email, source, consentTimestamp, consentTextVersion)
 *
 * Provider selection via process.env.EMAIL_PROVIDER:
 *   - 'emailoctopus' (DEFAULT — passes all 6 Free-plan checks: REST API v2, Double Opt-In PENDING,
 *                     tags up to 10, custom fields up to 10, 2,500 subscribers / 10k sends/mo, custom domain)
 *   - 'kit'          (Kit / ConvertKit v4 API — requires paid Creator plan for API access;
 *                     uses 2-step inactive upsert + Form subscription for strict Double Opt-In)
 *   - 'buttondown'   (Buttondown REST API — native Double Opt-In & metadata; tags require paid tier)
 */

export type SubscriptionSource =
  | 'solar-term-letter'
  | 'objects-waitlist'
  | 'hero-reading'
  | 'philosophy-page'
  | 'calculator-page';

export const CONSENT_TEXT_VERSION = '2026-12-v1';

export interface SubscribeResult {
  ok: boolean;
  provider: 'emailoctopus' | 'kit' | 'buttondown';
  status: 'pending_confirmation' | 'already_subscribed' | 'misconfigured' | 'error';
  message: string;
}

export interface EmailProviderAdapter {
  readonly name: 'emailoctopus' | 'kit' | 'buttondown';
  subscribe(
    email: string,
    source: SubscriptionSource,
    consentTimestamp: string,
    consentTextVersion: string
  ): Promise<SubscribeResult>;
}

/**
 * 1) EmailOctopus v2 API Adapter (Recommended Free Plan Default)
 * Docs: https://emailoctopus.com/api-documentation/v2
 * Required env vars:
 *   EMAILOCTOPUS_API_KEY
 *   EMAILOCTOPUS_LIST_ID
 * Pre-create 3 custom fields on the list in EmailOctopus dashboard:
 *   Source, ConsentTimestamp, ConsentTextVersion
 * Enable Double Opt-In on the list -> creating with status 'pending' sends the confirmation email.
 */
const emailOctopusAdapter: EmailProviderAdapter = {
  name: 'emailoctopus',
  async subscribe(email, source, consentTimestamp, consentTextVersion) {
    const apiKey = process.env.EMAILOCTOPUS_API_KEY;
    const listId = process.env.EMAILOCTOPUS_LIST_ID;
    if (!apiKey || !listId) {
      return {
        ok: false,
        provider: 'emailoctopus',
        status: 'misconfigured',
        message: 'Email service is not configured yet (missing EMAILOCTOPUS_API_KEY or EMAILOCTOPUS_LIST_ID).',
      };
    }

    const res = await fetch(
      `https://api.emailoctopus.com/lists/${encodeURIComponent(listId)}/contacts`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          email_address: email,
          status: 'pending', // Triggers Double Opt-In confirmation email when DOI is enabled on list
          tags: [source],
          fields: {
            Source: source,
            ConsentTimestamp: consentTimestamp,
            ConsentTextVersion: consentTextVersion,
          },
        }),
      }
    );

    if (res.status === 409) {
      return {
        ok: true,
        provider: 'emailoctopus',
        status: 'already_subscribed',
        message: 'This email is already on the list. Please check your inbox for the confirmation note.',
      };
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      return {
        ok: false,
        provider: 'emailoctopus',
        status: 'error',
        message: `EmailOctopus API error (${res.status}): ${detail.slice(0, 160)}`,
      };
    }

    return {
      ok: true,
      provider: 'emailoctopus',
      status: 'pending_confirmation',
      message: 'Please check your inbox to confirm your subscription (double opt-in).',
    };
  },
};

/**
 * 2) Kit (formerly ConvertKit) v4 API Adapter
 * Note: Kit's Free Newsletter plan does NOT include REST API access (Creator paid tier required).
 * Implements strict Double Opt-In via 2-step workflow:
 *   Step A: POST /v4/subscribers with state: 'inactive' + custom fields
 *   Step B: POST /v4/forms/{KIT_FORM_ID}/subscribers/{id} (triggers Form Double Opt-In email)
 *   Step C: POST /v4/tags/{tagId}/subscribers/{id} (optional tag mapping via KIT_TAG_MAP JSON)
 */
const kitAdapter: EmailProviderAdapter = {
  name: 'kit',
  async subscribe(email, source, consentTimestamp, consentTextVersion) {
    const apiKey = process.env.KIT_API_KEY;
    const formId = process.env.KIT_FORM_ID;
    if (!apiKey || !formId) {
      return {
        ok: false,
        provider: 'kit',
        status: 'misconfigured',
        message: 'Kit adapter requires KIT_API_KEY and KIT_FORM_ID (Creator plan or higher).',
      };
    }

    const headers = {
      'Content-Type': 'application/json',
      'X-Kit-Api-Key': apiKey,
    };

    // Step A: Upsert inactive subscriber with consent custom fields
    const subRes = await fetch('https://api.kit.com/v4/subscribers', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email_address: email,
        state: 'inactive',
        fields: {
          source,
          consent_timestamp: consentTimestamp,
          consent_text_version: consentTextVersion,
        },
      }),
    });

    if (!subRes.ok) {
      const detail = await subRes.text().catch(() => '');
      return {
        ok: false,
        provider: 'kit',
        status: 'error',
        message: `Kit subscriber API error (${subRes.status}): ${detail.slice(0, 160)}`,
      };
    }

    const subJson = (await subRes.json()) as { subscriber?: { id?: number | string } };
    const subscriberId = subJson?.subscriber?.id;
    if (!subscriberId) {
      return {
        ok: false,
        provider: 'kit',
        status: 'error',
        message: 'Kit did not return a subscriber ID.',
      };
    }

    // Step B: Attach to Double Opt-In Form so Kit dispatches the confirmation email
    const formRes = await fetch(
      `https://api.kit.com/v4/forms/${encodeURIComponent(formId)}/subscribers/${subscriberId}`,
      { method: 'POST', headers, body: '{}' }
    );
    if (!formRes.ok) {
      return {
        ok: false,
        provider: 'kit',
        status: 'error',
        message: `Kit form opt-in error (${formRes.status}).`,
      };
    }

    // Step C: Apply source tag if KIT_TAG_MAP JSON is configured (e.g. {"solar-term-letter":"12345"})
    if (process.env.KIT_TAG_MAP) {
      try {
        const tagMap = JSON.parse(process.env.KIT_TAG_MAP) as Record<string, string>;
        const tagId = tagMap[source];
        if (tagId) {
          await fetch(
            `https://api.kit.com/v4/tags/${encodeURIComponent(tagId)}/subscribers/${subscriberId}`,
            { method: 'POST', headers, body: '{}' }
          );
        }
      } catch {
        // Non-fatal if optional tag map JSON is invalid
      }
    }

    return {
      ok: true,
      provider: 'kit',
      status: 'pending_confirmation',
      message: 'Please check your inbox to confirm your subscription (double opt-in).',
    };
  },
};

/**
 * 3) Buttondown REST API Adapter
 * Native Double Opt-In enforced by default; metadata stores consent audit fields cleanly.
 */
const buttondownAdapter: EmailProviderAdapter = {
  name: 'buttondown',
  async subscribe(email, source, consentTimestamp, consentTextVersion) {
    const apiKey = process.env.BUTTONDOWN_API_KEY;
    if (!apiKey) {
      return {
        ok: false,
        provider: 'buttondown',
        status: 'misconfigured',
        message: 'Buttondown adapter requires BUTTONDOWN_API_KEY.',
      };
    }

    const res = await fetch('https://api.buttondown.com/v1/subscribers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Token ${apiKey}`,
      },
      body: JSON.stringify({
        email_address: email,
        type: 'unactivated',
        tags: [source],
        metadata: {
          source,
          consent_timestamp: consentTimestamp,
          consent_text_version: consentTextVersion,
        },
      }),
    });

    if (res.status === 400 || res.status === 409) {
      const txt = await res.text().catch(() => '');
      if (txt.toLowerCase().includes('already')) {
        return {
          ok: true,
          provider: 'buttondown',
          status: 'already_subscribed',
          message: 'This email is already on the list.',
        };
      }
      return {
        ok: false,
        provider: 'buttondown',
        status: 'error',
        message: `Buttondown API error (${res.status}): ${txt.slice(0, 160)}`,
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        provider: 'buttondown',
        status: 'error',
        message: `Buttondown API error (${res.status}).`,
      };
    }

    return {
      ok: true,
      provider: 'buttondown',
      status: 'pending_confirmation',
      message: 'Please check your inbox to confirm your subscription (double opt-in).',
    };
  },
};

const ADAPTERS: Record<EmailProviderAdapter['name'], EmailProviderAdapter> = {
  emailoctopus: emailOctopusAdapter,
  kit: kitAdapter,
  buttondown: buttondownAdapter,
};

export function getActiveEmailProvider(): EmailProviderAdapter {
  const configured = (process.env.EMAIL_PROVIDER || 'emailoctopus').toLowerCase();
  if (configured === 'kit' || configured === 'buttondown' || configured === 'emailoctopus') {
    return ADAPTERS[configured];
  }
  return ADAPTERS.emailoctopus;
}

/**
 * Unified single entry point requested by architecture spec.
 */
export async function subscribe(
  email: string,
  source: SubscriptionSource,
  consentTimestamp: string,
  consentTextVersion: string = CONSENT_TEXT_VERSION
): Promise<SubscribeResult> {
  const provider = getActiveEmailProvider();
  return provider.subscribe(email, source, consentTimestamp, consentTextVersion);
}
