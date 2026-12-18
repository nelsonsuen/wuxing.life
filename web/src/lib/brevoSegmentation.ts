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
  fourPillars?: string;
  elementPercentages?: {
    wood: number;
    fire: number;
    earth: number;
    metal: number;
    water: number;
  };
  visitorTimezone?: string;
}

export interface ExistingBrevoContactAttributes {
  FIRST_SOURCE?: unknown;
  SOURCE_FORMS?: unknown;
  INTEREST_OBJECTS?: unknown;
  OPT_IN_READING?: unknown;
  OPT_IN_SOLAR_LETTER?: unknown;
  OPT_IN_OBJECTS_WAITLIST?: unknown;
  [key: string]: unknown;
}

export interface MergeContactOptions {
  /** Existing contact attributes returned by GET /v3/contacts/{email}, or null on 404 (new contact) */
  existing?: ExistingBrevoContactAttributes | null;
  /** True if GET /v3/contacts/{email} failed transiently — avoids clobbering existing history */
  lookupFailed?: boolean;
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

export function formatDayMasterAttribute(
  stem?: string,
  polarity?: 'Yang' | 'Yin',
  element?: FiveElement
): string | undefined {
  if (!element) return undefined;
  const desc = [polarity, element].filter(Boolean).join(' ');
  return stem ? `${stem} · ${desc}` : desc;
}

function parseCsvList(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function unionOrderedStrings(existing: string[], incoming: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...existing, ...incoming]) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(clean);
    }
  }
  return merged;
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
 * Pure non-destructive Brevo `/v3/contacts` attribute builder (v6.3.2):
 * - Keeps `SOURCE_FORM` updated to the latest submission for backward compatibility.
 * - Preserves `FIRST_SOURCE` if already populated (write-once).
 * - Appends & deduplicates `sourceForm` into `SOURCE_FORMS` (preserving insertion order).
 * - Sets sticky `OPT_IN_*` boolean to `true` and NEVER flips an existing `true` back to `false`.
 * - On `objects_waitlist`, union-merges newly selected `interestObjects` with existing `INTEREST_OBJECTS`.
 * - On `hero_reading`, writes chart attributes + `DAY_MASTER` + `FOUR_PILLARS`.
 * - On `solar_letter` / `objects_waitlist`, NEVER clears or overwrites existing chart attributes.
 * - If `lookupFailed` is true, omits history fields (`FIRST_SOURCE`, `SOURCE_FORMS`) so transient
 *   GET failures never overwrite existing contact history.
 */
export function buildBrevoContactAttributes(
  payload: BrevoSegmentationPayload,
  opts: MergeContactOptions = {}
): Record<string, string | boolean> {
  const sourceForm = resolveSourceForm(payload);
  const existing = opts.existing ?? null;
  const lookupFailed = Boolean(opts.lookupFailed);

  const attributes: Record<string, string | boolean> = {
    SOURCE_FORM: sourceForm,
  };

  if (payload.visitorTimezone) attributes.TIMEZONE = payload.visitorTimezone;

  // Sticky OPT_IN_* booleans: set current form to true, preserve any existing true, NEVER write false
  if (sourceForm === 'hero_reading' || existing?.OPT_IN_READING === true) {
    attributes.OPT_IN_READING = true;
  }
  if (sourceForm === 'solar_letter' || existing?.OPT_IN_SOLAR_LETTER === true) {
    attributes.OPT_IN_SOLAR_LETTER = true;
  }
  if (sourceForm === 'objects_waitlist' || existing?.OPT_IN_OBJECTS_WAITLIST === true) {
    attributes.OPT_IN_OBJECTS_WAITLIST = true;
  }

  // Write-once FIRST_SOURCE & deduplicated SOURCE_FORMS history (only when lookup succeeded or 404)
  if (!lookupFailed) {
    const existingFirst =
      typeof existing?.FIRST_SOURCE === 'string' && existing.FIRST_SOURCE.trim()
        ? existing.FIRST_SOURCE.trim()
        : '';
    attributes.FIRST_SOURCE = existingFirst || sourceForm;

    const existingForms = parseCsvList(existing?.SOURCE_FORMS);
    const mergedForms = unionOrderedStrings(existingForms, [sourceForm]);
    attributes.SOURCE_FORMS = mergedForms.join(',');
  }

  // Union-merge INTEREST_OBJECTS on objects_waitlist only (never wipe prior selections)
  if (sourceForm === 'objects_waitlist') {
    const incomingInterests = payload.interestObjects ?? [];
    if (!lookupFailed) {
      const existingInterests = parseCsvList(existing?.INTEREST_OBJECTS);
      const mergedInterests = unionOrderedStrings(existingInterests, incomingInterests);
      if (mergedInterests.length > 0) {
        attributes.INTEREST_OBJECTS = mergedInterests.join(', ');
      }
    } else if (incomingInterests.length > 0) {
      attributes.INTEREST_OBJECTS = unionOrderedStrings([], incomingInterests).join(', ');
    }
  }

  // Chart attributes + DAY_MASTER + FOUR_PILLARS on hero_reading only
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
    const dayMasterAttr = formatDayMasterAttribute(
      payload.dayMasterStem,
      payload.dayMasterPolarity,
      payload.primaryElement
    );
    if (dayMasterAttr) attributes.DAY_MASTER = dayMasterAttr;
    if (payload.fourPillars) attributes.FOUR_PILLARS = payload.fourPillars;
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
