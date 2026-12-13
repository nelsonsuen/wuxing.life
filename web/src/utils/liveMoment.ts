import { Solar } from 'lunar-javascript';
import {
  calculateBaZiFiveElements,
  type BaZiCalculationResult,
  type FiveElement,
} from '@/utils/baziCalculator';

export const SOLAR_TERM_MAP: Record<string, { en: string; element: FiveElement }> = {
  立春: { en: 'Start of Spring', element: 'Wood' },
  雨水: { en: 'Rain Water', element: 'Wood' },
  惊蛰: { en: 'Awakening', element: 'Wood' },
  春分: { en: 'Spring Equinox', element: 'Wood' },
  清明: { en: 'Clear & Bright', element: 'Wood' },
  谷雨: { en: 'Grain Rain', element: 'Earth' },
  立夏: { en: 'Start of Summer', element: 'Fire' },
  小满: { en: 'Grain Buds', element: 'Fire' },
  芒种: { en: 'Grain in Ear', element: 'Fire' },
  夏至: { en: 'Summer Solstice', element: 'Fire' },
  小暑: { en: 'Minor Heat', element: 'Fire' },
  大暑: { en: 'Major Heat', element: 'Earth' },
  立秋: { en: 'Start of Autumn', element: 'Metal' },
  处暑: { en: 'End of Heat', element: 'Metal' },
  白露: { en: 'White Dew', element: 'Metal' },
  秋分: { en: 'Autumn Equinox', element: 'Metal' },
  寒露: { en: 'Cold Dew', element: 'Metal' },
  霜降: { en: "Frost's Descent", element: 'Earth' },
  立冬: { en: 'Start of Winter', element: 'Water' },
  小雪: { en: 'Minor Snow', element: 'Water' },
  大雪: { en: 'Major Snow', element: 'Water' },
  冬至: { en: 'Winter Solstice', element: 'Water' },
  小寒: { en: 'Minor Cold', element: 'Water' },
  大寒: { en: 'Major Cold', element: 'Earth' },
};

interface ShichenMeta {
  zhi: string;
  zhLabel: string;
  enName: string;
  element: FiveElement;
}

/** 12 Chinese two-hour Shichen periods starting at 23:00 (Zi) */
const SHICHEN_ORDER: ShichenMeta[] = [
  { zhi: '子', zhLabel: '子时', enName: 'Midnight Hour', element: 'Water' },
  { zhi: '丑', zhLabel: '丑时', enName: 'Still Hour', element: 'Earth' },
  { zhi: '寅', zhLabel: '寅时', enName: 'Dawn Hour', element: 'Wood' },
  { zhi: '卯', zhLabel: '卯时', enName: 'Sunrise Hour', element: 'Wood' },
  { zhi: '辰', zhLabel: '辰时', enName: 'Morning Hour', element: 'Earth' },
  { zhi: '巳', zhLabel: '巳时', enName: 'Late Morning', element: 'Fire' },
  { zhi: '午', zhLabel: '午时', enName: 'High Noon', element: 'Fire' },
  { zhi: '未', zhLabel: '未时', enName: 'Afternoon Hour', element: 'Earth' },
  { zhi: '申', zhLabel: '申时', enName: 'Late Afternoon', element: 'Metal' },
  { zhi: '酉', zhLabel: '酉时', enName: 'Dusk Hour', element: 'Metal' },
  { zhi: '戌', zhLabel: '戌时', enName: 'Twilight Hour', element: 'Earth' },
  { zhi: '亥', zhLabel: '亥时', enName: 'Deep Night', element: 'Water' },
];

export interface DayMasterStory {
  title: string;
  newbornLine: string;
  personalLine: string;
}

export const DAY_MASTER_STORIES: Record<string, DayMasterStory> = {
  甲: {
    title: 'Tall Cedar',
    newbornLine: 'Arrives with quiet vertical drive and an instinct to build lasting things.',
    personalLine: 'You carry upright creative momentum and thrive with clear room to grow.',
  },
  乙: {
    title: 'Spring Vine',
    newbornLine: 'Arrives with graceful adaptability, warmth, and persistent quiet growth.',
    personalLine: 'You bend without breaking and flourish in light-filled, living spaces.',
  },
  丙: {
    title: 'Midday Sun',
    newbornLine: 'Arrives radiant, generous, and naturally drawn to bring warmth to a room.',
    personalLine: 'Your presence energizes others; soft dusk rituals keep your flame steady.',
  },
  丁: {
    title: 'Hearth Ember',
    newbornLine: 'Arrives with focused warmth, subtle perception, and luminous calm.',
    personalLine: 'You shine through nuance and craft—best protected from harsh, hurried glare.',
  },
  戊: {
    title: 'Sunlit Ridge',
    newbornLine: 'Arrives grounded, steady, and instinctively trusted in times of change.',
    personalLine: 'You anchor those around you; honest stone and wood keep your clarity sharp.',
  },
  己: {
    title: 'Garden Clay',
    newbornLine: 'Arrives tactile, thoughtful, and gifted at shaping quiet everyday harmony.',
    personalLine: 'You turn ordinary routines into sanctuary when visual noise stays low.',
  },
  庚: {
    title: 'Forged Brass',
    newbornLine: 'Arrives decisive, clear-eyed, and drawn to clean lines and honest structure.',
    personalLine: 'You cut through ambiguity; warm materials balance your natural precision.',
  },
  辛: {
    title: 'Cut Quartz',
    newbornLine: 'Arrives refined, discerning, and finely attuned to light and proportion.',
    personalLine: 'You notice every detail in a room—intentional subtraction restores your ease.',
  },
  壬: {
    title: 'Open Tide',
    newbornLine: 'Arrives expansive, strategic, and pulled toward deep, unhurried horizons.',
    personalLine: 'Your mind moves in wide currents; grounding textures help ideas take form.',
  },
  癸: {
    title: 'Morning Dew',
    newbornLine: 'Arrives reflective, quietly perceptive, and deeply restorative to be near.',
    personalLine: 'You sense subtle shifts first; gentle warmth and stillness keep you replenished.',
  },
};

export const ELEMENT_HERO_PLATES: Record<
  FiveElement,
  { src: string; alt: string; caption: string; ambientGlow: string }
> = {
  Wood: {
    src: '/images/elements/hero-wood.jpg',
    alt: 'Sunlit modern American architectural corner with olive and fiddle-leaf foliage casting organic shadows on plaster and walnut',
    caption: 'Walnut Grain & Morning Canopy',
    ambientGlow: 'rgba(61, 107, 79, 0.28)',
  },
  Fire: {
    src: '/images/elements/hero-fire.jpg',
    alt: 'Golden-hour dusk inside a refined modern living space with glowing plaster hearth and amber glass candle',
    caption: 'Hearth Light & Amber Dusk',
    ambientGlow: 'rgba(184, 74, 57, 0.28)',
  },
  Earth: {
    src: '/images/elements/hero-earth.jpg',
    alt: 'Afternoon California light raking across honed travertine stone plinths, stoneware, and warm bouclé',
    caption: 'Honed Travertine & Sandstone',
    ambientGlow: 'rgba(166, 130, 85, 0.28)',
  },
  Metal: {
    src: '/images/elements/hero-metal.jpg',
    alt: 'Crisp architectural sunlight illuminating a brushed brass dome lamp and sterling silver bowl on pale limestone',
    caption: 'Brushed Brass & Crisp Light',
    ambientGlow: 'rgba(122, 127, 134, 0.28)',
  },
  Water: {
    src: '/images/elements/hero-water.jpg',
    alt: 'Blue-hour twilight reflections through a smoked fluted glass carafe and matte black obsidian stone dish',
    caption: 'Twilight Glass & Still Water',
    ambientGlow: 'rgba(47, 79, 107, 0.30)',
  },
};

export interface LiveMomentSnapshot {
  isoDate: string;
  hhmm: string;
  formattedDate: string;
  formattedTime: string;
  secondsProgress: number;
  solarTermZh: string;
  solarTermEn: string;
  solarTermElement: FiveElement;
  shichen: ShichenMeta & {
    nextZhLabel: string;
    nextElement: FiveElement;
    countdown: string;
  };
  bazi: BaZiCalculationResult;
  story: DayMasterStory;
}

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getShichenTiming(date: Date) {
  const h = date.getHours();
  const m = date.getMinutes();
  const s = date.getSeconds();

  // Shichen index: 23:00-00:59 -> 0 (子), 01:00-02:59 -> 1 (丑), ..., 21:00-22:59 -> 11 (亥)
  const index = Math.floor(((h + 1) % 24) / 2);
  const current = SHICHEN_ORDER[index];
  const next = SHICHEN_ORDER[(index + 1) % 12];

  // Seconds remaining until next odd hour (01:00, 03:00, ..., 23:00)
  const secondsIntoWindow = ((h + 1) % 2) * 3600 + m * 60 + s;
  const remaining = Math.max(1, 7200 - secondsIntoWindow);
  const remH = Math.floor(remaining / 3600);
  const remM = Math.floor((remaining % 3600) / 60);
  const remS = remaining % 60;

  return {
    ...current,
    nextZhLabel: next.zhLabel,
    nextElement: next.element,
    countdown: `${pad2(remH)}:${pad2(remM)}:${pad2(remS)}`,
  };
}

export function getLiveMomentSnapshot(date: Date): LiveMomentSnapshot {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  const second = date.getSeconds();

  const isoDate = `${year}-${pad2(month)}-${pad2(day)}`;
  const hhmm = `${pad2(hour)}:${pad2(minute)}`;

  const solar = Solar.fromYmdHms(year, month, day, hour, minute, second);
  const lunar = solar.getLunar();
  const solarTermZh = lunar.getPrevJieQi(true).getName();
  const termInfo = SOLAR_TERM_MAP[solarTermZh] ?? {
    en: 'Seasonal Turn',
    element: 'Water' as const,
  };

  const bazi = calculateBaZiFiveElements({
    birthDate: isoDate,
    birthTime: hhmm,
    unknownTime: false,
  });

  const story = DAY_MASTER_STORIES[bazi.dayMaster.stem] ?? DAY_MASTER_STORIES['甲'];

  return {
    isoDate,
    hhmm,
    formattedDate: `${MONTHS_SHORT[month - 1]} ${pad2(day)}, ${year}`,
    formattedTime: `${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
    secondsProgress: second / 60,
    solarTermZh,
    solarTermEn: termInfo.en,
    solarTermElement: termInfo.element,
    shichen: getShichenTiming(date),
    bazi,
    story,
  };
}
