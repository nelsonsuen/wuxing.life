import type { FiveElement } from '@/utils/baziCalculator';

export type ElementSlug = Lowercase<FiveElement>;
export type PlatePairKey = `${ElementSlug}-${ElementSlug}`;

export interface WallpaperArchetype {
  /** Canonical plate pair key: `${primary}-${secondary}` (all 25 entries) */
  key: PlatePairKey;
  /** Exact static WebP master plate path in /public/wallpapers/ (1290x2796) */
  platePath: `/wallpapers/${PlatePairKey}.webp`;
  /** Canonical English chart title used identically in Hero headline & filenames */
  name: string;
  /** URL & export filename slug */
  slug: string;
  primary: FiveElement;
  secondary: FiveElement;
  /** Valid static /reading/[slug] editorial guide route */
  readingSlug: string;
}

/**
 * Canonical 25-entry Dominant × Secondary Chart Registry (v6.0).
 * Every primary-secondary pair maps 1:1 to its pre-sized 1290×2796 WebP master plate
 * and finalized English poetic title. Strictly 100% English.
 */
export const WALLPAPER_ARCHETYPES: Record<PlatePairKey, WallpaperArchetype> = {
  // Wood Dominant
  'wood-wood': {
    key: 'wood-wood',
    platePath: '/wallpapers/wood-wood.webp',
    name: 'Deep Canopy',
    slug: 'deep-canopy',
    primary: 'Wood',
    secondary: 'Wood',
    readingSlug: 'tall-cedar',
  },
  'wood-fire': {
    key: 'wood-fire',
    platePath: '/wallpapers/wood-fire.webp',
    name: 'Amber Bough',
    slug: 'amber-bough',
    primary: 'Wood',
    secondary: 'Fire',
    readingSlug: 'tall-cedar',
  },
  'wood-earth': {
    key: 'wood-earth',
    platePath: '/wallpapers/wood-earth.webp',
    name: 'Cedar Grove',
    slug: 'cedar-grove',
    primary: 'Wood',
    secondary: 'Earth',
    readingSlug: 'tall-cedar',
  },
  'wood-metal': {
    key: 'wood-metal',
    platePath: '/wallpapers/wood-metal.webp',
    name: 'Silver Pine',
    slug: 'silver-pine',
    primary: 'Wood',
    secondary: 'Metal',
    readingSlug: 'spring-vine',
  },
  'wood-water': {
    key: 'wood-water',
    platePath: '/wallpapers/wood-water.webp',
    name: 'Moss Mist',
    slug: 'moss-mist',
    primary: 'Wood',
    secondary: 'Water',
    readingSlug: 'spring-vine',
  },

  // Fire Dominant
  'fire-wood': {
    key: 'fire-wood',
    platePath: '/wallpapers/fire-wood.webp',
    name: 'Kindled Dawn',
    slug: 'kindled-dawn',
    primary: 'Fire',
    secondary: 'Wood',
    readingSlug: 'midday-sun',
  },
  'fire-fire': {
    key: 'fire-fire',
    platePath: '/wallpapers/fire-fire.webp',
    name: 'Cinnabar Noon',
    slug: 'cinnabar-noon',
    primary: 'Fire',
    secondary: 'Fire',
    readingSlug: 'midday-sun',
  },
  'fire-earth': {
    key: 'fire-earth',
    platePath: '/wallpapers/fire-earth.webp',
    name: 'Hearth Ember',
    slug: 'hearth-ember',
    primary: 'Fire',
    secondary: 'Earth',
    readingSlug: 'hearth-ember',
  },
  'fire-metal': {
    key: 'fire-metal',
    platePath: '/wallpapers/fire-metal.webp',
    name: 'Tempered Glow',
    slug: 'tempered-glow',
    primary: 'Fire',
    secondary: 'Metal',
    readingSlug: 'hearth-ember',
  },
  'fire-water': {
    key: 'fire-water',
    platePath: '/wallpapers/fire-water.webp',
    name: 'Steam Valley',
    slug: 'steam-valley',
    primary: 'Fire',
    secondary: 'Water',
    readingSlug: 'hearth-ember',
  },

  // Earth Dominant
  'earth-wood': {
    key: 'earth-wood',
    platePath: '/wallpapers/earth-wood.webp',
    name: 'Terrace Bloom',
    slug: 'terrace-bloom',
    primary: 'Earth',
    secondary: 'Wood',
    readingSlug: 'garden-clay',
  },
  'earth-fire': {
    key: 'earth-fire',
    platePath: '/wallpapers/earth-fire.webp',
    name: 'Kiln Stone',
    slug: 'kiln-stone',
    primary: 'Earth',
    secondary: 'Fire',
    readingSlug: 'sunlit-ridge',
  },
  'earth-earth': {
    key: 'earth-earth',
    platePath: '/wallpapers/earth-earth.webp',
    name: 'Sunlit Ridge',
    slug: 'sunlit-ridge',
    primary: 'Earth',
    secondary: 'Earth',
    readingSlug: 'sunlit-ridge',
  },
  'earth-metal': {
    key: 'earth-metal',
    platePath: '/wallpapers/earth-metal.webp',
    name: 'Gilded Ochre',
    slug: 'gilded-ochre',
    primary: 'Earth',
    secondary: 'Metal',
    readingSlug: 'garden-clay',
  },
  'earth-water': {
    key: 'earth-water',
    platePath: '/wallpapers/earth-water.webp',
    name: 'Clay Spring',
    slug: 'clay-spring',
    primary: 'Earth',
    secondary: 'Water',
    readingSlug: 'garden-clay',
  },

  // Metal Dominant
  'metal-wood': {
    key: 'metal-wood',
    platePath: '/wallpapers/metal-wood.webp',
    name: 'Frost Cypress',
    slug: 'frost-cypress',
    primary: 'Metal',
    secondary: 'Wood',
    readingSlug: 'cut-quartz',
  },
  'metal-fire': {
    key: 'metal-fire',
    platePath: '/wallpapers/metal-fire.webp',
    name: 'Brushed Copper',
    slug: 'brushed-copper',
    primary: 'Metal',
    secondary: 'Fire',
    readingSlug: 'forged-brass',
  },
  'metal-earth': {
    key: 'metal-earth',
    platePath: '/wallpapers/metal-earth.webp',
    name: 'Warm Pewter',
    slug: 'warm-pewter',
    primary: 'Metal',
    secondary: 'Earth',
    readingSlug: 'forged-brass',
  },
  'metal-metal': {
    key: 'metal-metal',
    platePath: '/wallpapers/metal-metal.webp',
    name: 'Forged Brass',
    slug: 'forged-brass',
    primary: 'Metal',
    secondary: 'Metal',
    readingSlug: 'forged-brass',
  },
  'metal-water': {
    key: 'metal-water',
    platePath: '/wallpapers/metal-water.webp',
    name: 'Cut Quartz',
    slug: 'cut-quartz',
    primary: 'Metal',
    secondary: 'Water',
    readingSlug: 'cut-quartz',
  },

  // Water Dominant
  'water-wood': {
    key: 'water-wood',
    platePath: '/wallpapers/water-wood.webp',
    name: 'River Reed',
    slug: 'river-reed',
    primary: 'Water',
    secondary: 'Wood',
    readingSlug: 'open-tide',
  },
  'water-fire': {
    key: 'water-fire',
    platePath: '/wallpapers/water-fire.webp',
    name: 'Dusk Current',
    slug: 'dusk-current',
    primary: 'Water',
    secondary: 'Fire',
    readingSlug: 'open-tide',
  },
  'water-earth': {
    key: 'water-earth',
    platePath: '/wallpapers/water-earth.webp',
    name: 'Still Shore',
    slug: 'still-shore',
    primary: 'Water',
    secondary: 'Earth',
    readingSlug: 'morning-dew',
  },
  'water-metal': {
    key: 'water-metal',
    platePath: '/wallpapers/water-metal.webp',
    name: 'Morning Dew',
    slug: 'morning-dew',
    primary: 'Water',
    secondary: 'Metal',
    readingSlug: 'morning-dew',
  },
  'water-water': {
    key: 'water-water',
    platePath: '/wallpapers/water-water.webp',
    name: 'Midnight Indigo',
    slug: 'midnight-indigo',
    primary: 'Water',
    secondary: 'Water',
    readingSlug: 'open-tide',
  },
};

export const WALLPAPER_ARCHETYPE_LIST: WallpaperArchetype[] = Object.values(WALLPAPER_ARCHETYPES);

export function getWallpaperArchetype(
  primary: FiveElement,
  secondary: FiveElement
): WallpaperArchetype {
  const key = `${primary.toLowerCase()}-${secondary.toLowerCase()}` as PlatePairKey;
  return WALLPAPER_ARCHETYPES[key] ?? WALLPAPER_ARCHETYPES['wood-earth'];
}

export function getWallpaperArchetypeBySlug(slug: string): WallpaperArchetype | undefined {
  const clean = slug.trim().toLowerCase();
  return WALLPAPER_ARCHETYPE_LIST.find((entry) => entry.slug === clean || entry.key === clean);
}
