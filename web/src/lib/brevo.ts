import type { FiveElement } from '../utils/baziCalculator.js';
import {
  buildElementalReadingEmail,
  formatElementBreakdown,
  type ReadingEmailData,
} from './readingEmailTemplate.js';

export interface BrevoChartPayload {
  email: string;
  birthDate?: string;
  birthTime?: string;
  archetypeName?: string;
  chartSlug?: string;
  wallpaperSlug?: string;
  primaryElement?: FiveElement;
  secondaryElement?: FiveElement;
  missingElement?: FiveElement;
  dayMasterStem?: string;
  dayMasterPolarity?: 'Yang' | 'Yin';
  elementPercentages?: {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
  };
  visitorTimezone?: string;
}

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

  return {
    apiKey,
    listId,
    listIdValid: Boolean(listIdRaw) && Number.isInteger(listId) && listId > 0,
    senderEmail,
    senderName,
    siteUrl,
  };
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

  // Build 8 structured custom contact attributes (omit empty strings cleanly)
  const attributes: Record<string, string> = {};
  if (payload.archetypeName) attributes.ARCHETYPE = payload.archetypeName;
  if (payload.primaryElement) attributes.PRIMARY_ELEMENT = payload.primaryElement;
  if (payload.secondaryElement) attributes.SECONDARY_ELEMENT = payload.secondaryElement;
  if (payload.missingElement) attributes.MISSING_ELEMENT = payload.missingElement;
  if (payload.wallpaperSlug) attributes.WALLPAPER_SLUG = payload.wallpaperSlug;
  if (payload.birthDate) attributes.BIRTH_DATE = payload.birthDate;
  if (payload.visitorTimezone) attributes.TIMEZONE = payload.visitorTimezone;
  if (payload.elementPercentages) {
    attributes.ELEMENT_BREAKDOWN = formatElementBreakdown(payload.elementPercentages);
  }

  // Step 1: Upsert contact into Brevo list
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

  // Step 2: Send Instant Email 0 transactional reading when chart details are supplied
  const hasFullChart = Boolean(
    payload.archetypeName &&
      payload.primaryElement &&
      payload.secondaryElement &&
      payload.missingElement &&
      payload.elementPercentages
  );

  if (!hasFullChart) {
    return {
      ok: true,
      status: 'subscribed',
      contactUpserted: true,
      contactHttpStatus: upsertRes.status,
      emailSent: false,
      message: `You're subscribed with ${payload.email}. Watch for the next seasonal note.`,
    };
  }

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
    elementPercentages: payload.elementPercentages!,
    birthDate: payload.birthDate,
    birthTime: payload.birthTime,
    siteUrl: cfg.siteUrl,
  };

  const { subject, htmlContent, textContent } = buildElementalReadingEmail(emailData);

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
