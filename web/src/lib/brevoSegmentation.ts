import type { FiveElement } from '../utils/baziCalculator.js';

export type SourceForm = 'hero_reading' | 'solar_letter' | 'objects_waitlist';

export interface BrevoSegmentationPayload {
  email: string;
  sourceForm?: SourceForm;
  interestObjects?: string[];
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

export function formatBreakdownString(pct: {
  wood: number;
  fire: number;
  earth: number;
  metal: number;
  water: number;
}): string {
  return `Wood ${pct.wood}% · Fire ${pct.fire}% · Earth ${pct.earth}% · Metal ${pct.metal}% · Water ${pct.water}%`;
}

/**
 * Resolves the effective Brevo source form.
 * Explicit `sourceForm` always wins; otherwise infer `hero_reading` when full chart fields exist.
 */
export function resolveSourceForm(payload: BrevoSegmentationPayload): SourceForm {
  if (
    payload.sourceForm === 'hero_reading' ||
    payload.sourceForm === 'solar_letter' ||
    payload.sourceForm === 'objects_waitlist'
  ) {
    return payload.sourceForm;
  }
  const hasChart = Boolean(
    payload.archetypeName &&
      payload.primaryElement &&
      payload.secondaryElement &&
      payload.missingElement &&
      payload.elementPercentages
  );
  return hasChart ? 'hero_reading' : 'solar_letter';
}

/**
 * Pure helper building the Brevo `/v3/contacts` `attributes` map.
 * Guardrail for repeat contacts:
 * - For `solar_letter` and `objects_waitlist`, NEVER include or overwrite existing chart attributes
 *   (ARCHETYPE, PRIMARY_ELEMENT, etc.); only write SOURCE_FORM, optional INTEREST_OBJECTS, and TIMEZONE.
 * - For `hero_reading`, write SOURCE_FORM + the 8 structured chart attributes (never uncreated attributes).
 */
export function buildBrevoContactAttributes(
  payload: BrevoSegmentationPayload
): Record<string, string> {
  const sourceForm = resolveSourceForm(payload);
  const attributes: Record<string, string> = {
    SOURCE_FORM: sourceForm,
  };

  if (payload.visitorTimezone) attributes.TIMEZONE = payload.visitorTimezone;

  if (sourceForm === 'objects_waitlist' && payload.interestObjects && payload.interestObjects.length > 0) {
    attributes.INTEREST_OBJECTS = payload.interestObjects.join(', ');
  }

  if (sourceForm === 'hero_reading') {
    if (payload.archetypeName) attributes.ARCHETYPE = payload.archetypeName;
    if (payload.primaryElement) attributes.PRIMARY_ELEMENT = payload.primaryElement;
    if (payload.secondaryElement) attributes.SECONDARY_ELEMENT = payload.secondaryElement;
    if (payload.missingElement) attributes.MISSING_ELEMENT = payload.missingElement;
    if (payload.wallpaperSlug) attributes.WALLPAPER_SLUG = payload.wallpaperSlug;
    if (payload.birthDate) attributes.BIRTH_DATE = payload.birthDate;
    if (payload.elementPercentages) {
      attributes.ELEMENT_BREAKDOWN = formatBreakdownString(payload.elementPercentages);
    }
  }

  return attributes;
}

/**
 * Only `hero_reading` submissions with full chart properties trigger transactional Email 0.
 * `solar_letter` and `objects_waitlist` sign-ups NEVER trigger Email 0.
 */
export function shouldSendTransactionalReading(payload: BrevoSegmentationPayload): boolean {
  if (resolveSourceForm(payload) !== 'hero_reading') return false;
  return Boolean(
    payload.archetypeName &&
      payload.primaryElement &&
      payload.secondaryElement &&
      payload.missingElement &&
      payload.elementPercentages
  );
}
