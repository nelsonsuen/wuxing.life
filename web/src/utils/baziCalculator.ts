const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

/** All 24 Solar Terms (二十四节气) in ecliptic longitude order (0° = Vernal Equinox) */
export interface SolarTermEntry {
  lon: number;
  en: string;
  zh: string;
  pinyin: string;
}

export const SOLAR_TERMS_24: ReadonlyArray<SolarTermEntry> = [
  { lon: 0, en: 'Spring Equinox', zh: '春分', pinyin: 'Chūnfēn' },
  { lon: 15, en: 'Clear and Bright', zh: '清明', pinyin: 'Qīngmíng' },
  { lon: 30, en: 'Grain Rain', zh: '谷雨', pinyin: 'Gǔyǔ' },
  { lon: 45, en: 'Start of Summer', zh: '立夏', pinyin: 'Lìxià' },
  { lon: 60, en: 'Grain Buds', zh: '小满', pinyin: 'Xiǎomǎn' },
  { lon: 75, en: 'Grain in Ear', zh: '芒种', pinyin: 'Mángzhòng' },
  { lon: 90, en: 'Summer Solstice', zh: '夏至', pinyin: 'Xiàzhì' },
  { lon: 105, en: 'Minor Heat', zh: '小暑', pinyin: 'Xiǎoshǔ' },
  { lon: 120, en: 'Major Heat', zh: '大暑', pinyin: 'Dàshǔ' },
  { lon: 135, en: 'Start of Autumn', zh: '立秋', pinyin: 'Lìqiū' },
  { lon: 150, en: 'End of Heat', zh: '处暑', pinyin: 'Chǔshǔ' },
  { lon: 165, en: 'White Dew', zh: '白露', pinyin: 'Báilù' },
  { lon: 180, en: 'Autumn Equinox', zh: '秋分', pinyin: 'Qiūfēn' },
  { lon: 195, en: 'Cold Dew', zh: '寒露', pinyin: 'Hánlù' },
  { lon: 210, en: 'Frost Descent', zh: '霜降', pinyin: 'Shuāngjiàng' },
  { lon: 225, en: 'Start of Winter', zh: '立冬', pinyin: 'Lìdōng' },
  { lon: 240, en: 'Minor Snow', zh: '小雪', pinyin: 'Xiǎoxuě' },
  { lon: 255, en: 'Major Snow', zh: '大雪', pinyin: 'Dàxuě' },
  { lon: 270, en: 'Winter Solstice', zh: '冬至', pinyin: 'Dōngzhì' },
  { lon: 285, en: 'Minor Cold', zh: '小寒', pinyin: 'Xiǎohán' },
  { lon: 300, en: 'Major Cold', zh: '大寒', pinyin: 'Dàhán' },
  { lon: 315, en: 'Start of Spring', zh: '立春', pinyin: 'Lìchūn' },
  { lon: 330, en: 'Rain Water', zh: '雨水', pinyin: 'Yǔshuǐ' },
  { lon: 345, en: 'Awakening of Insects', zh: '惊蛰', pinyin: 'Jīngzhé' },
];

export interface NextSolarTermInfo {
  en: string;
  zh: string;
  pinyin: string;
  daysUntil: number;
  isToday: boolean;
  exactUtcIso: string;
  exactCst: string;
}

function jdUtcToEpochMs(jdUtc: number): number {
  return (jdUtc - 2440587.5) * 86400000;
}

function localDayNumber(utcMs: number, tzOffsetMinutes: number): number {
  return Math.floor((utcMs + tzOffsetMinutes * 60000) / 86400000);
}

/**
 * Dynamically calculates the upcoming (or today's) Solar Term among all 24 Solar Terms
 * using exact astronomical UTC transition timestamps and the visitor's local calendar date.
 *
 * @param now Reference instant (defaults to current visitor Date)
 * @param tzOffsetMinutes Visitor UTC offset in minutes east of UTC (e.g. UTC+8 -> +480, UTC-8 -> -480).
 *                        Defaults to -now.getTimezoneOffset().
 */
export function getNextSolarTerm(
  now: Date = new Date(),
  tzOffsetMinutes: number = -now.getTimezoneOffset()
): NextSolarTermInfo {
  const nowMs = now.getTime();
  const jdNow = gregorianToJd(
    now.getUTCFullYear(),
    now.getUTCMonth() + 1,
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds()
  );
  const lon = sunApparentLongitude(jdNow);
  const curIdx = Math.floor(lon / 15) % 24;
  const nextIdx = (curIdx + 1) % 24;

  const prevTerm = SOLAR_TERMS_24[curIdx];
  const nextTerm = SOLAR_TERMS_24[nextIdx];

  const degSincePrev = ((lon - prevTerm.lon) % 360 + 360) % 360;
  const degToNext = ((nextTerm.lon - lon) % 360 + 360) % 360 || 15;

  const prevJd = findSolarLongitudeJd(prevTerm.lon, jdNow - degSincePrev / 0.985647);
  const nextJd = findSolarLongitudeJd(nextTerm.lon, jdNow + degToNext / 0.985647);

  const prevUtcMs = jdUtcToEpochMs(prevJd);
  const nextUtcMs = jdUtcToEpochMs(nextJd);

  const nowLocalDay = localDayNumber(nowMs, tzOffsetMinutes);
  const prevLocalDay = localDayNumber(prevUtcMs, tzOffsetMinutes);
  const nextLocalDay = localDayNumber(nextUtcMs, tzOffsetMinutes);

  // If the exact solar term moment already occurred earlier TODAY in the visitor's local timezone,
  // today is still that solar term day (daysUntil = 0).
  if (prevLocalDay === nowLocalDay) {
    return {
      en: prevTerm.en,
      zh: prevTerm.zh,
      pinyin: prevTerm.pinyin,
      daysUntil: 0,
      isToday: true,
      exactUtcIso: new Date(prevUtcMs).toISOString(),
      exactCst: jdToCstString(prevJd),
    };
  }

  const daysUntil = Math.max(0, nextLocalDay - nowLocalDay);
  return {
    en: nextTerm.en,
    zh: nextTerm.zh,
    pinyin: nextTerm.pinyin,
    daysUntil,
    isToday: daysUntil === 0,
    exactUtcIso: new Date(nextUtcMs).toISOString(),
    exactCst: jdToCstString(nextJd),
  };
}

/** The 12 Jie (节) Solar Terms that govern BaZi Month & Year Pillar boundaries */
const JIE_TERMS: ReadonlyArray<{ name: string; lon: number; monthIndex: number }> = [
  { name: '立春', lon: 315, monthIndex: 0 }, // 寅月 (Feb)
  { name: '惊蛰', lon: 345, monthIndex: 1 }, // 卯月 (Mar)
  { name: '清明', lon: 15, monthIndex: 2 },  // 辰月 (Apr)
  { name: '立夏', lon: 45, monthIndex: 3 },  // 巳月 (May)
  { name: '芒种', lon: 75, monthIndex: 4 },  // 午月 (Jun)
  { name: '小暑', lon: 105, monthIndex: 5 }, // 未月 (Jul)
  { name: '立秋', lon: 135, monthIndex: 6 }, // 申月 (Aug)
  { name: '白露', lon: 165, monthIndex: 7 }, // 酉月 (Sep)
  { name: '寒露', lon: 195, monthIndex: 8 }, // 戌月 (Oct)
  { name: '立冬', lon: 225, monthIndex: 9 }, // 亥月 (Nov)
  { name: '大雪', lon: 255, monthIndex: 10 }, // 子月 (Dec)
  { name: '小寒', lon: 285, monthIndex: 11 }, // 丑月 (Jan)
];

function gregorianToJd(y: number, m: number, d: number, hour = 0, min = 0, sec = 0): number {
  let yy = y;
  let mm = m;
  if (mm <= 2) {
    yy -= 1;
    mm += 12;
  }
  const A = Math.floor(yy / 100);
  const B = 2 - A + Math.floor(A / 4);
  const dayFrac = (hour + min / 60 + sec / 3600) / 24;
  return Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm + 1)) + d + dayFrac + B - 1524.5;
}

function jdToCstString(jdUtc: number): string {
  // Convert UTC JD to UTC+8 (standard Chinese solar-term almanac convention)
  const jd = jdUtc + 8 / 24 + 0.5;
  const Z = Math.floor(jd);
  const F = jd - Z;
  let A = Z;
  if (Z >= 2299161) {
    const alpha = Math.floor((Z - 1867216.25) / 36524.25);
    A = Z + 1 + alpha - Math.floor(alpha / 4);
  }
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  const totalSec = Math.round(F * 86400);
  const hh = Math.floor(totalSec / 3600) % 24;
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const p2 = (n: number) => String(n).padStart(2, '0');
  return `${year}-${p2(month)}-${p2(day)} ${p2(hh)}:${p2(mm)}:${p2(ss)}`;
}

/**
 * Jean Meeus Astronomical Algorithms (Ch. 25): apparent solar ecliptic longitude in degrees [0, 360).
 * Accuracy < 0.005 deg (~1 min of time) across 1900-2100.
 */
function sunApparentLongitude(jdUtc: number): number {
  const T = (jdUtc - 2451545.0) / 36525.0;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * (Math.PI / 180);
  const C =
    (1.914602 - T * (0.004817 + 0.000014 * T)) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const trueLon = L0 + C;
  const omega = (125.04 - 1934.136 * T) * (Math.PI / 180);
  const apparent = trueLon - 0.00569 - 0.00478 * Math.sin(omega);
  return ((apparent % 360) + 360) % 360;
}

/** Signed shortest angular difference (lon - target) in (-180, 180] */
function angleDiff(lon: number, target: number): number {
  let d = ((lon - target) % 360 + 540) % 360 - 180;
  return d;
}

/** Newton-Raphson solver for exact UTC JD when Sun reaches target ecliptic longitude near jdGuess */
function findSolarLongitudeJd(targetLon: number, jdGuess: number): number {
  let jd = jdGuess;
  for (let i = 0; i < 8; i++) {
    const lon = sunApparentLongitude(jd);
    const diff = angleDiff(lon, targetLon);
    if (Math.abs(diff) < 1e-6) break;
    // Sun moves ~0.9856 deg/day
    jd -= diff / 0.985647;
  }
  return jd;
}

function resolveSolarTermBoundaries(jdUtc: number) {
  const lon = sunApparentLongitude(jdUtc);
  // Sector 0 = [315, 345) 立春, Sector 1 = [345, 15) 惊蛰, ..., Sector 11 = [285, 315) 小寒
  const shifted = ((lon - 315) % 360 + 360) % 360;
  const idx = Math.floor(shifted / 30);
  const nextIdx = (idx + 1) % 12;

  const prevTerm = JIE_TERMS[idx];
  const nextTerm = JIE_TERMS[nextIdx];

  const degSincePrev = shifted - idx * 30;
  const degToNext = 30 - degSincePrev;

  const prevJd = findSolarLongitudeJd(prevTerm.lon, jdUtc - degSincePrev / 0.9856);
  const nextJd = findSolarLongitudeJd(nextTerm.lon, jdUtc + degToNext / 0.9856);

  return { prevTerm, prevJd, nextTerm, nextJd, monthIndex: idx };
}

export type FiveElement = 'Metal' | 'Wood' | 'Water' | 'Fire' | 'Earth';

export interface ElementLifestylePrescription {
  key: FiveElement;
  zhName: string;
  pinyin: string;
  colorHex: string;
  /** Higher-contrast display hex for text/borders on light paper backgrounds */
  displayHex: string;
  season: string;
  direction: string;
  archetype: string;
  energyKeyword: string;
  shortDescription: string;
  whenBalanced: string;
  whenLacking: string;
  colors: string[];
  materials: string[];
  scents: string[];
  spaceShift: string;
  wearableHint: string;
  dailyRitual: string;
}

export interface PillarInfo {
  label: 'Year' | 'Month' | 'Day' | 'Hour';
  zhLabel: string;
  gan: string;
  zhi: string;
  ganZhi: string;
  ganElement: FiveElement;
  zhiMainElement: FiveElement;
  hiddenStems: Array<{ stem: string; element: FiveElement; weight: number }>;
}

export interface BaZiCalculationInput {
  /** YYYY-MM-DD Gregorian birth date */
  birthDate: string;
  /** HH:mm 24-hour local birth time (optional) */
  birthTime?: string;
  /** True when user does not know exact birth time (falls back to 3 pillars) */
  unknownTime?: boolean;
}

export interface BaZiCalculationResult {
  input: BaZiCalculationInput;
  mode: '4-Pillar (8 Characters)' | '3-Pillar (6 Characters — Unknown Hour)';
  pillars: {
    year: PillarInfo;
    month: PillarInfo;
    day: PillarInfo;
    hour: PillarInfo | null;
  };
  solarTermContext: {
    prevJieName: string;
    prevJieTime: string;
    nextJieName: string;
    nextJieTime: string;
  };
  dayMaster: {
    stem: string;
    element: FiveElement;
    meta: ElementLifestylePrescription;
  };
  rawScores: Record<FiveElement, number>;
  percentages: Record<FiveElement, number>;
  dominantElement: FiveElement;
  lackingElement: FiveElement;
  secondaryLackingElement: FiveElement;
  supportingParentElement: FiveElement;
  prescription: ElementLifestylePrescription;
}

export const FIVE_ELEMENT_ORDER: FiveElement[] = [
  'Wood',
  'Fire',
  'Earth',
  'Metal',
  'Water',
];

/** wuxing.life standard 5-Element metadata, palette, and non-superstitious lifestyle prescriptions */
export const FIVE_ELEMENT_META: Record<FiveElement, ElementLifestylePrescription> = {
  Wood: {
    key: 'Wood',
    zhName: '木',
    pinyin: 'Mù',
    colorHex: '#3D6B4F',
    displayHex: '#3D6B4F',
    season: 'Spring',
    direction: 'East & Southeast',
    archetype: 'The Quiet Grower',
    energyKeyword: 'Growth & Vitality',
    shortDescription:
      'Upward momentum, creative expansion, flexibility under pressure, and fresh beginnings.',
    whenBalanced:
      'You start projects with clarity, adapt gracefully to change, and feel energized by learning.',
    whenLacking:
      'You may feel stuck in routines, hesitant to initiate new chapters, or creatively drained indoors.',
    colors: ['Deep forest green', 'Sage', 'Warm olive', 'Teal'],
    materials: ['Walnut & ash wood', 'Bamboo', 'Raw linen', 'Living botanicals'],
    scents: ['Hinoki cypress', 'Cedarwood', 'Vetiver', 'Crushed pine needle'],
    spaceShift:
      'Place a tall leafy plant or solid walnut organizer in the East corner of your desk or living room to introduce vertical upward energy.',
    wearableHint:
      'Minimal green aventurine or jade accents, moss-toned silk scarves, or organic linen textures.',
    dailyRitual:
      'Take a 10-minute morning walk near trees before opening your inbox; stretch upward to release stagnation.',
  },
  Fire: {
    key: 'Fire',
    zhName: '火',
    pinyin: 'Huǒ',
    colorHex: '#B84A39',
    displayHex: '#B84A39',
    season: 'Summer',
    direction: 'South',
    archetype: 'The Warm Catalyst',
    energyKeyword: 'Radiance & Drive',
    shortDescription:
      'Warmth, visibility, charismatic expression, joy, and the spark that turns ideas into action.',
    whenBalanced:
      'You communicate effortlessly, inspire people around you, and move through work with natural enthusiasm.',
    whenLacking:
      'You may experience afternoon fatigue, low motivation, or hesitation to be seen and share your voice.',
    colors: ['Terracotta', 'Cinnabar red', 'Burnt amber', 'Soft rose clay'],
    materials: ['Warm lighting', 'Amber glass', 'Unglazed terracotta', 'Hand-poured beeswax'],
    scents: ['Warm amber', 'Sweet orange peel', 'Cinnamon bark', 'Sandalwood'],
    spaceShift:
      'Replace harsh overhead LEDs with a 2700K warm desk lamp or terracotta incense burner in the South zone of your room.',
    wearableHint:
      'Subtle garnet or carnelian pendants, warm gold/rose-gold minimalist jewelry, or terracotta accents.',
    dailyRitual:
      'Light an incense stick or candle at dusk as a clean boundary between work hours and evening warmth.',
  },
  Earth: {
    key: 'Earth',
    zhName: '土',
    pinyin: 'Tǔ',
    colorHex: '#C9924A',
    displayHex: '#9E6E2E',
    season: 'Late Summer & Seasonal Transitions',
    direction: 'Center, Southwest & Northeast',
    archetype: 'The Grounded Anchor',
    energyKeyword: 'Grounding & Stability',
    shortDescription:
      'Nourishment, emotional steadiness, trust, and the quiet center that holds busy days together.',
    whenBalanced:
      'You stay calm during uncertainty, follow through consistently, and make spaces feel instantly welcoming.',
    whenLacking:
      'Your mind may race between unfinished tabs, leaving you overstimulated, scattered, or ungrounded.',
    colors: ['Warm sand', 'Ochre', 'Travertine beige', 'Muted clay'],
    materials: ['Raw stoneware ceramic', 'Natural travertine', 'Heavy cotton', 'Terracotta'],
    scents: ['Patchouli', 'Roasted oolong', 'Earthy sandalwood', 'Dry fig'],
    spaceShift:
      'Anchor your desk with a heavy travertine catch-all tray or matte stoneware mug—tactile weight signals safety to your nervous system.',
    wearableHint:
      'Smoky quartz or tiger-eye stone bracelets, matte ceramic beads, or warm sand-toned knit accessories.',
    dailyRitual:
      'Drink a warm cup of roasted tea without screens for five minutes mid-afternoon to pull attention back into your body.',
  },
  Metal: {
    key: 'Metal',
    zhName: '金',
    pinyin: 'Jīn',
    colorHex: '#C9CDD2',
    displayHex: '#6E747C',
    season: 'Autumn',
    direction: 'West & Northwest',
    archetype: 'The Refined Minimalist',
    energyKeyword: 'Clarity & Precision',
    shortDescription:
      'Structure, discernment, clean boundaries, editorial taste, and the courage to let go of clutter.',
    whenBalanced:
      'You make crisp decisions, protect your time effortlessly, and thrive in calm, uncluttered environments.',
    whenLacking:
      'You may struggle to say no, accumulate digital or physical clutter, or feel foggy about priorities.',
    colors: ['Warm ivory', 'Brushed silver', 'Pewter grey', 'Champagne brass'],
    materials: ['Brushed brass', 'Stainless steel', 'Porcelain', 'Clear quartz'],
    scents: ['White tea', 'Eucalyptus', 'Frankincense', 'Crisp bergamot'],
    spaceShift:
      'Clear 30% of your desk surface and introduce one sculptural brushed-brass incense holder or sleek metal tray in the West zone.',
    wearableHint:
      'Sculptural sterling silver rings, brushed steel or white-gold minimalist chains, and clear quartz pieces.',
    dailyRitual:
      'End each evening with a 3-minute surface reset and write down only three non-negotiable priorities for tomorrow.',
  },
  Water: {
    key: 'Water',
    zhName: '水',
    pinyin: 'Shuǐ',
    colorHex: '#2F4F6B',
    displayHex: '#2F4F6B',
    season: 'Winter',
    direction: 'North',
    archetype: 'The Deep Strategist',
    energyKeyword: 'Flow & Stillness',
    shortDescription:
      'Intuition, deep rest, strategic wisdom, quiet adaptability, and effortless forward flow.',
    whenBalanced:
      'You read subtle situations accurately, stay composed under pressure, and recharge deeply in solitude.',
    whenLacking:
      'You may push too hard on willpower alone, run hot with impatience, or neglect quiet reflection.',
    colors: ['Ink navy', 'Slate blue', 'Mist grey-blue', 'Charcoal'],
    materials: ['Rippled glass', 'Obsidian stone', 'Fluid silk', 'Dark slate'],
    scents: ['Sea salt', 'Rain-soaked moss', 'Blue cypress', 'White lotus'],
    spaceShift:
      'Add a rippled hand-blown glass carafe on your desk or hang fluid, dark-toned abstract art on the North wall of your workspace.',
    wearableHint:
      'Aquamarine, labradorite, or obsidian minimalist bracelets, and deep indigo or slate-toned accessories.',
    dailyRitual:
      'Keep a glass of room-temperature water within reach and schedule 15 minutes of unhurried silence before sleep.',
  },
};

const STEM_TO_ELEMENT: Record<string, FiveElement> = {
  甲: 'Wood',
  乙: 'Wood',
  丙: 'Fire',
  丁: 'Fire',
  戊: 'Earth',
  己: 'Earth',
  庚: 'Metal',
  辛: 'Metal',
  壬: 'Water',
  癸: 'Water',
};

const BRANCH_HIDDEN_STEMS: Record<string, Array<{ stem: string; weight: number }>> = {
  子: [{ stem: '癸', weight: 1.0 }],
  丑: [
    { stem: '己', weight: 0.6 },
    { stem: '癸', weight: 0.3 },
    { stem: '辛', weight: 0.1 },
  ],
  寅: [
    { stem: '甲', weight: 0.6 },
    { stem: '丙', weight: 0.3 },
    { stem: '戊', weight: 0.1 },
  ],
  卯: [{ stem: '乙', weight: 1.0 }],
  辰: [
    { stem: '戊', weight: 0.6 },
    { stem: '乙', weight: 0.3 },
    { stem: '癸', weight: 0.1 },
  ],
  巳: [
    { stem: '丙', weight: 0.6 },
    { stem: '戊', weight: 0.3 },
    { stem: '庚', weight: 0.1 },
  ],
  午: [
    { stem: '丁', weight: 0.7 },
    { stem: '己', weight: 0.3 },
  ],
  未: [
    { stem: '己', weight: 0.6 },
    { stem: '丁', weight: 0.3 },
    { stem: '乙', weight: 0.1 },
  ],
  申: [
    { stem: '庚', weight: 0.6 },
    { stem: '壬', weight: 0.3 },
    { stem: '戊', weight: 0.1 },
  ],
  酉: [{ stem: '辛', weight: 1.0 }],
  戌: [
    { stem: '戊', weight: 0.6 },
    { stem: '辛', weight: 0.3 },
    { stem: '丁', weight: 0.1 },
  ],
  亥: [
    { stem: '壬', weight: 0.7 },
    { stem: '甲', weight: 0.3 },
  ],
};

/** Generating Cycle (相生): Parent element that nourishes the target element */
export const GENERATING_PARENT: Record<FiveElement, FiveElement> = {
  Wood: 'Water',
  Fire: 'Wood',
  Earth: 'Fire',
  Metal: 'Earth',
  Water: 'Metal',
};

const PILLAR_MULTIPLIERS = {
  Year: { stem: 1.0, branch: 1.0 },
  Month: { stem: 1.2, branch: 2.0 },
  Day: { stem: 1.2, branch: 1.5 },
  Hour: { stem: 1.0, branch: 1.2 },
};

function buildPillarInfo(
  label: PillarInfo['label'],
  zhLabel: string,
  gan: string,
  zhi: string
): PillarInfo {
  const hidden = (BRANCH_HIDDEN_STEMS[zhi] || []).map((item) => ({
    stem: item.stem,
    element: STEM_TO_ELEMENT[item.stem],
    weight: item.weight,
  }));

  return {
    label,
    zhLabel,
    gan,
    zhi,
    ganZhi: `${gan}${zhi}`,
    ganElement: STEM_TO_ELEMENT[gan],
    zhiMainElement: hidden[0]?.element ?? 'Earth',
    hiddenStems: hidden,
  };
}

/**
 * Core BaZi & Five Elements calculator powered by lunar-javascript.
 * Uses exact 24 Solar Term transition timestamps for Month/Year pillar boundaries
 * and weighted hidden stems inside the 12 Earthly Branches.
 */
export function calculateBaZiFiveElements(
  input: BaZiCalculationInput
): BaZiCalculationResult {
  const [yearStr, monthStr, dayStr] = input.birthDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!year || !month || !day || year < 1900 || year > 2100) {
    throw new Error('Please enter a valid Gregorian birth date between 1900 and 2100.');
  }

  const hasKnownTime = !input.unknownTime && Boolean(input.birthTime);
  let hour = 12;
  let minute = 0;

  if (hasKnownTime && input.birthTime) {
    const [hStr, mStr] = input.birthTime.split(':');
    hour = Number(hStr) || 0;
    minute = Number(mStr) || 0;
  }

  // Interpret input timestamp in standard UTC+8 solar-term meridian for pillar boundary parity
  const jdUtc = gregorianToJd(year, month, day, hour, minute, 0) - 8 / 24;
  const { prevTerm, prevJd, nextTerm, nextJd, monthIndex } = resolveSolarTermBoundaries(jdUtc);

  // BaZi Year flips cleanly at Lichun (立春, 315°): if date is in Jan/early Feb before Lichun, use year - 1
  const lichunGuess = gregorianToJd(year, 2, 4, 0, 0, 0) - 8 / 24;
  const lichunJd = findSolarLongitudeJd(315, lichunGuess);
  const baziYear = jdUtc < lichunJd ? year - 1 : year;

  const yearStemIdx = ((baziYear - 4) % 10 + 10) % 10;
  const yearBranchIdx = ((baziYear - 4) % 12 + 12) % 12;

  // Month Pillar: Five-Tiger Derivation (五虎遁) from Year Stem + Solar Term monthIndex (0 = 寅月)
  const monthStemStart = ((yearStemIdx % 5) * 2 + 2) % 10;
  const monthStemIdx = (monthStemStart + monthIndex) % 10;
  const monthBranchIdx = (2 + monthIndex) % 12;

  // Day Pillar: Exact Julian Day Number Sexagenary Cycle (2000-01-01 JDN 2451545 -> 戊午 = 54)
  // Standard modern BaZi sect 2: late Zi hour (23:00-23:59) stays on current calendar day pillar
  const dayJdn = Math.floor(gregorianToJd(year, month, day, 12, 0, 0) + 0.5);
  const dayCycle = ((dayJdn + 49) % 60 + 60) % 60;
  const dayStemIdx = dayCycle % 10;
  const dayBranchIdx = dayCycle % 12;

  // Hour Pillar: Five-Rat Derivation (五鼠遁); in sect 2, late Zi hour (23:00-23:59) uses next day's stem
  const hourBranchIdx = Math.floor(((hour + 1) % 24) / 2);
  const hourBaseDayStem = hour >= 23 ? (dayStemIdx + 1) % 10 : dayStemIdx;
  const hourStemStart = (hourBaseDayStem % 5) * 2;
  const hourStemIdx = (hourStemStart + hourBranchIdx) % 10;

  const yearPillar = buildPillarInfo(
    'Year',
    '年柱',
    HEAVENLY_STEMS[yearStemIdx],
    EARTHLY_BRANCHES[yearBranchIdx]
  );
  const monthPillar = buildPillarInfo(
    'Month',
    '月柱',
    HEAVENLY_STEMS[monthStemIdx],
    EARTHLY_BRANCHES[monthBranchIdx]
  );
  const dayPillar = buildPillarInfo(
    'Day',
    '日柱',
    HEAVENLY_STEMS[dayStemIdx],
    EARTHLY_BRANCHES[dayBranchIdx]
  );
  const hourPillar = hasKnownTime
    ? buildPillarInfo(
        'Hour',
        '时柱',
        HEAVENLY_STEMS[hourStemIdx],
        EARTHLY_BRANCHES[hourBranchIdx]
      )
    : null;

  const rawScores: Record<FiveElement, number> = {
    Metal: 0,
    Wood: 0,
    Water: 0,
    Fire: 0,
    Earth: 0,
  };

  const activePillars: PillarInfo[] = [yearPillar, monthPillar, dayPillar];
  if (hourPillar) {
    activePillars.push(hourPillar);
  }

  for (const pillar of activePillars) {
    const mult = PILLAR_MULTIPLIERS[pillar.label];
    rawScores[pillar.ganElement] += 1.0 * mult.stem;
    for (const hs of pillar.hiddenStems) {
      rawScores[hs.element] += hs.weight * mult.branch;
    }
  }

  const totalScore = Object.values(rawScores).reduce((sum, val) => sum + val, 0);
  const elements: FiveElement[] = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

  const exactPercentages = elements.map((el) => ({
    el,
    exact: totalScore > 0 ? (rawScores[el] / totalScore) * 100 : 20,
  }));

  const percentages: Record<FiveElement, number> = {
    Metal: 0,
    Wood: 0,
    Water: 0,
    Fire: 0,
    Earth: 0,
  };

  let floorSum = 0;
  const remainders = exactPercentages.map((item) => {
    const floored = Math.floor(item.exact);
    percentages[item.el] = floored;
    floorSum += floored;
    return { el: item.el, rem: item.exact - floored };
  });

  remainders.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < 100 - floorSum; i++) {
    percentages[remainders[i].el] += 1;
  }

  const sortedByScore = [...elements].sort((a, b) => rawScores[a] - rawScores[b]);
  const lackingElement = sortedByScore[0];
  const secondaryLackingElement = sortedByScore[1];
  const dominantElement = sortedByScore[sortedByScore.length - 1];

  return {
    input,
    mode: hasKnownTime
      ? '4-Pillar (8 Characters)'
      : '3-Pillar (6 Characters — Unknown Hour)',
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    },
    solarTermContext: {
      prevJieName: prevTerm.name,
      prevJieTime: jdToCstString(prevJd),
      nextJieName: nextTerm.name,
      nextJieTime: jdToCstString(nextJd),
    },
    dayMaster: {
      stem: dayPillar.gan,
      element: dayPillar.ganElement,
      meta: FIVE_ELEMENT_META[dayPillar.ganElement],
    },
    rawScores,
    percentages,
    dominantElement,
    lackingElement,
    secondaryLackingElement,
    supportingParentElement: GENERATING_PARENT[lackingElement],
    prescription: FIVE_ELEMENT_META[lackingElement],
  };
}
