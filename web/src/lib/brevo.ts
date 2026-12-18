import {
  buildElementalReadingEmail,
  type ReadingEmailData,
} from './readingEmailTemplate.js';
import {
  buildBrevoContactAttributes,
  resolveSourceForm,
  shouldSendTransactionalReading,
  type BrevoSegmentationPayload,
  type ExistingBrevoContactAttributes,
  type SourceForm,
} from './brevoSegmentation.js';
import { buildUnsubscribeUrl } from './unsubscribeToken.js';

export type { SourceForm };
export type BrevoChartPayload = BrevoSegmentationPayload;
export {
  buildBrevoContactAttributes,
  resolveSourceForm,
  shouldSendTransactionalReading,
};

export interface BrevoPipelineResult {
  ok: boolean;
  status: 'sent' | 'subscribed' | 'misconfigured' | 'error';
  message: string;
  contactUpserted?: boolean;
  contactHttpStatus?: number;
  emailSent?: boolean;
  emailHttpStatus?: number;
  messageId?: string;
}

function getBrevoConfig() {
  const apiKey = process.env.BREVO_API_KEY?.trim() || '';
  const listIdRaw = process.env.BREVO_LIST_ID?.trim() || '';
  const listId = Number(listIdRaw);
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || 'hello@wuxing.life';
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || 'WUXING LIFE';
  const siteUrl = (process.env.SITE_URL || process.env.PUBLIC_SITE_URL || 'https://wuxing.life').trim();
  const unsubscribeSecret = process.env.UNSUBSCRIBE_SECRET?.trim() || '';
  const businessPostalAddress = process.env.BUSINESS_POSTAL_ADDRESS?.trim() || '';

  return {
    apiKey,
    listId,
    listIdValid: Boolean(listIdRaw) && Number.isInteger(listId) && listId > 0,
    senderEmail,
    senderName,
    siteUrl,
    unsubscribeSecret,
    businessPostalAddress,
  };
}

async function fetchExistingContactAttributes(
  email: string,
  headers: Record<string, string>
): Promise<{ existing: ExistingBrevoContactAttributes | null; lookupFailed: boolean }> {
  try {
    const res = await fetch(
      `https://api.brevo.com/v3/contacts/${encodeURIComponent(email)}`,
      {
        method: 'GET',
        headers,
      }
    );
    if (res.status === 404) {
      return { existing: null, lookupFailed: false };
    }
    if (!res.ok) {
      console.warn(`[brevo] contact lookup returned HTTP ${res.status}; preserving existing fields`);
      return { existing: null, lookupFailed: true };
    }
    const data = (await res.json().catch(() => ({}))) as {
      attributes?: ExistingBrevoContactAttributes;
    };
    return { existing: data.attributes ?? {}, lookupFailed: false };
  } catch {
    console.warn('[brevo] contact lookup network error; preserving existing fields');
    return { existing: null, lookupFailed: true };
  }
}

/**
 * Brevo v3 REST API Pipeline:
 *   1. Contact Upsert (`POST https://api.brevo.com/v3/contacts` with `updateEnabled: true`)
 *      saving all 8 structured custom attributes for automated Brevo Flows & future Klaviyo portability.
 *   2. Instant Email 0 (`POST https://api.brevo.com/v3/smtp/email`) delivering the tailored
 *      Full Elemental Reading when chart properties are included.
 */
export async function upsertBrevoContactAndSendReading(
  payload: BrevoChartPayload
): Promise<BrevoPipelineResult> {
  const cfg = getBrevoConfig();

  if (!cfg.apiKey || !cfg.listIdValid) {
    return {
      ok: false,
      status: 'misconfigured',
      message:
        'Email delivery is not configured yet. Please set BREVO_API_KEY and a numeric BREVO_LIST_ID.',
    };
  }

  const headers = {
    'api-key': cfg.apiKey,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  const sourceForm = resolveSourceForm(payload);

  // Step 1a: Look up existing contact so sticky flags, FIRST_SOURCE, SOURCE_FORMS, and INTEREST_OBJECTS merge non-destructively
  const { existing, lookupFailed } = await fetchExistingContactAttributes(payload.email, headers);
  const attributes = buildBrevoContactAttributes(payload, { existing, lookupFailed });

  // Step 1b: Upsert contact into Brevo list
  const upsertRes = await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      email: payload.email,
      listIds: [cfg.listId],
      updateEnabled: true,
      attributes,
    }),
  });

  if (!upsertRes.ok) {
    const detail = await upsertRes.text().catch(() => '');
    return {
      ok: false,
      status: 'error',
      contactUpserted: false,
      message: `Unable to save your subscription right now (Brevo contact status ${upsertRes.status}). ${detail.slice(0, 120)}`.trim(),
    };
  }

  // Step 2: Send Instant Email 0 transactional reading ONLY for `hero_reading` submissions
  if (!shouldSendTransactionalReading(payload)) {
    const confirmMessage =
      sourceForm === 'objects_waitlist'
        ? `You're on the 2027 Objects waitlist with ${payload.email}. We'll write before the first drop.`
        : `You're subscribed to the Solar Term Letter with ${payload.email}. Watch for the next seasonal note.`;
    return {
      ok: true,
      status: 'subscribed',
      contactUpserted: true,
      contactHttpStatus: upsertRes.status,
      emailSent: false,
      message: confirmMessage,
    };
  }

  const unsub = buildUnsubscribeUrl(cfg.siteUrl, payload.email, cfg.unsubscribeSecret);

  const emailData: ReadingEmailData = {
    email: payload.email,
    archetypeName: payload.archetypeName!,
    chartSlug:
      payload.chartSlug ||
      payload.archetypeName!.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    wallpaperSlug: payload.wallpaperSlug || 'wood-earth',
    primaryElement: payload.primaryElement!,
    secondaryElement: payload.secondaryElement!,
    missingElement: payload.missingElement!,
    dayMasterStem: payload.dayMasterStem,
    dayMasterPolarity: payload.dayMasterPolarity,
    fourPillars: payload.fourPillars,
    elementPercentages: payload.elementPercentages!,
    birthDate: payload.birthDate,
    birthTime: payload.birthTime,
    siteUrl: cfg.siteUrl,
    unsubscribeUrl: unsub.url,
    businessPostalAddress: cfg.businessPostalAddress || undefined,
  };

  const { subject, htmlContent, textContent } = buildElementalReadingEmail(emailData);

  const emailHeaders: Record<string, string> = unsub.isSigned
    ? {
        'List-Unsubscribe': `<${unsub.url}>, <mailto:hello@wuxing.life?subject=Unsubscribe>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      }
    : {
        'List-Unsubscribe': '<mailto:hello@wuxing.life?subject=Unsubscribe>',
      };

  const emailRes = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sender: {
        name: cfg.senderName,
        email: cfg.senderEmail,
      },
      replyTo: {
        name: 'WUXING LIFE',
        email: 'hello@wuxing.life',
      },
      to: [{ email: payload.email }],
      subject,
      htmlContent,
      textContent,
      headers: emailHeaders,
      tags: ['email-0-reading', `primary-${emailData.primaryElement.toLowerCase()}`],
    }),
  });

  if (!emailRes.ok) {
    const detail = await emailRes.text().catch(() => '');
    return {
      ok: false,
      status: 'error',
      contactUpserted: true,
      contactHttpStatus: upsertRes.status,
      emailSent: false,
      emailHttpStatus: emailRes.status,
      message: `We saved your profile, but couldn't dispatch the email just now (Brevo send status ${emailRes.status}). ${detail.slice(0, 120)}`.trim(),
    };
  }

  const emailJson = (await emailRes.json().catch(() => ({}))) as { messageId?: string };

  return {
    ok: true,
    status: 'sent',
    contactUpserted: true,
    contactHttpStatus: upsertRes.status,
    emailSent: true,
    emailHttpStatus: emailRes.status,
    messageId: emailJson.messageId,
    message: `Your ${emailData.archetypeName} reading is on its way to ${payload.email}. Check your inbox (or Promotions tab).`,
  };
}
