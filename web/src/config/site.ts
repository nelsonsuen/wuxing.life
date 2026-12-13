const rawSiteUrl = (
  import.meta.env.PUBLIC_SITE_URL ||
  (typeof process !== 'undefined' ? process.env.PUBLIC_SITE_URL : '') ||
  'https://wuxing.life'
).replace(/\/+$/, '');

const explicitNoindex =
  import.meta.env.PUBLIC_NOINDEX === 'true' ||
  (typeof process !== 'undefined' && process.env.PUBLIC_NOINDEX === 'true');

const vercelPreviewEnv =
  typeof process !== 'undefined' &&
  Boolean(process.env.VERCEL_ENV) &&
  process.env.VERCEL_ENV !== 'production';

const isNonCanonicalHost = !/^https:\/\/wuxing\.life$/i.test(rawSiteUrl);

export const SITE = {
  name: 'wuxing.life',
  title: 'wuxing.life — The Five Elements, translated for modern life',
  description:
    'A plain-English guide to Wuxing (Five Elements), modern Feng Shui, and seasonal living—for calmer rooms, clear routines, and everyday balance.',
  url: rawSiteUrl,
  /** True on preview/staging builds or whenever PUBLIC_NOINDEX=true -> emits noindex, nofollow */
  isPreview: explicitNoindex || vercelPreviewEnv || isNonCanonicalHost,
  locale: 'en_US',
  email: 'hello@wuxing.life',
  social: {
    pinterest: 'https://pinterest.com/wuxinglife',
    instagram: 'https://instagram.com/wuxing.life',
    tiktok: 'https://tiktok.com/@wuxing.life',
  },
  /** Server-side Vercel Function endpoint (email API keys stay strictly in env vars, never client JS) */
  waitlistEndpoint: import.meta.env.PUBLIC_WAITLIST_ENDPOINT || '/api/subscribe',
} as const;

export const CONTENT_PILLARS = [
  {
    id: 'feng-shui',
    label: 'Feng Shui & Spaces',
    shortLabel: 'Feng Shui',
    description:
      'Practical spatial alignment for modern apartments, home offices, and bedrooms—without superstition.',
  },
  {
    id: 'five-elements',
    label: 'Five Elements (Wuxing)',
    shortLabel: 'Five Elements',
    description:
      'Understand Wood, Fire, Earth, Metal, and Water cycles to balance your personal energy, colors, and materials.',
  },
  {
    id: 'eastern-wisdom',
    label: 'Eastern Wisdom & Rituals',
    shortLabel: 'Eastern Wisdom',
    description:
      '24 Solar Terms, Yin-Yang rhythms, and grounded Eastern philosophy translated for modern burnout.',
  },
] as const;

export type ContentPillarId = (typeof CONTENT_PILLARS)[number]['id'];
