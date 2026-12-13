import type { FiveElement } from '@/utils/baziCalculator';

export type ObjectCategory = 'Desk & Home Object' | 'Wearable Accessory' | 'Ritual Tool';

export interface CuratedObject {
  id: string;
  title: string;
  subtitle: string;
  element: FiveElement;
  category: ObjectCategory;
  priceRangeUsd: string;
  material: string;
  whyItWorks: string;
  /** Phase 2: Amazon / Etsy / ShareASale / Impact affiliate URL */
  affiliateUrl?: string;
  /** Phase 3: Shopify Checkout permalink or /shop/[slug] route */
  shopifyCheckoutUrl?: string;
  status: 'coming-soon' | 'affiliate' | 'in-stock';
}

/**
 * Curated $30-$99 objects catalog structured for smooth Phase 1 -> Phase 2 -> Phase 3 transition.
 * Phase 1 renders these as tasteful "Curated Edit — Launching Soon" previews with waitlist capture.
 */
export const CURATED_OBJECTS: CuratedObject[] = [
  {
    id: 'wood-walnut-desk-tray',
    title: 'Solid Black Walnut Desk Valet',
    subtitle: 'Architectural storage for keys, pens, and daily focus tools',
    element: 'Wood',
    category: 'Desk & Home Object',
    priceRangeUsd: '$48',
    material: 'Oiled American Black Walnut',
    whyItWorks: 'Brings living grain texture and calm upward growth energy to digital workspaces.',
    status: 'coming-soon',
  },
  {
    id: 'wood-jade-cord-bracelet',
    title: 'Minimal Nephrite Jade Thread Bracelet',
    subtitle: 'Adjustable knotted cord with brushed matte bead',
    element: 'Wood',
    category: 'Wearable Accessory',
    priceRangeUsd: '$42',
    material: 'Natural Nephrite Jade & Waxed Silk Cord',
    whyItWorks: 'Featherlight daily reminder of flexibility and quiet expansion.',
    status: 'coming-soon',
  },
  {
    id: 'fire-terracotta-incense-vessel',
    title: 'Sculpted Terracotta Incense Chamber',
    subtitle: 'Hand-finished matte clay cone & stick burner',
    element: 'Fire',
    category: 'Ritual Tool',
    priceRangeUsd: '$54',
    material: 'Unglazed Red Terracotta Clay',
    whyItWorks: 'Anchors an intentional dusk transition ritual with gentle warmth and aroma.',
    status: 'coming-soon',
  },
  {
    id: 'fire-garnet-pendant',
    title: 'Raw Almandine Garnet Minimal Pendant',
    subtitle: 'Delicate 18k gold-vermeil chain with single facet stone',
    element: 'Fire',
    category: 'Wearable Accessory',
    priceRangeUsd: '$68',
    material: 'Natural Garnet & 18k Gold Vermeil',
    whyItWorks: 'Subtle cinder-toned warmth that elevates everyday monochrome outfits.',
    status: 'coming-soon',
  },
  {
    id: 'earth-travertine-catchall',
    title: 'Honed Italian Travertine Catch-All Dish',
    subtitle: 'Heavy tactile stone dish for rings, watches, and crystals',
    element: 'Earth',
    category: 'Desk & Home Object',
    priceRangeUsd: '$58',
    material: 'Natural Unfilled Travertine Stone',
    whyItWorks: 'Physical weight and porous mineral warmth ground cluttered nightstands and desks.',
    status: 'coming-soon',
  },
  {
    id: 'earth-stoneware-tea-cup',
    title: 'Wabi-Sabi Raw Stoneware Tea Vessel',
    subtitle: 'Hand-thrown speckled clay tumbler for afternoon oolong',
    element: 'Earth',
    category: 'Ritual Tool',
    priceRangeUsd: '$38',
    material: 'High-Fire Speckled Stoneware',
    whyItWorks: 'Turns a five-minute tea break into a tactile grounding pause.',
    status: 'coming-soon',
  },
  {
    id: 'metal-brass-incense-bar',
    title: 'Brushed Brass Linear Incense Bar',
    subtitle: 'Minimalist solid-milled ash catcher with precision slot',
    element: 'Metal',
    category: 'Desk & Home Object',
    priceRangeUsd: '$46',
    material: 'Solid Brushed H59 Brass',
    whyItWorks: 'Clean geometry and natural patina bring crisp boundaries and visual clarity.',
    status: 'coming-soon',
  },
  {
    id: 'metal-silver-adjustable-ring',
    title: 'Open Arc Sterling Silver Band',
    subtitle: 'Adjustable brushed-finish minimalist ring (zero sizing guesswork)',
    element: 'Metal',
    category: 'Wearable Accessory',
    priceRangeUsd: '$56',
    material: '925 Recycled Sterling Silver',
    whyItWorks: 'Refined Metal-element linework designed for effortless everyday stacking.',
    status: 'coming-soon',
  },
  {
    id: 'water-rippled-glass-carafe',
    title: 'Hand-Blown Rippled Glass Bedside Carafe',
    subtitle: 'Fluted smoked-blue glass vessel with nesting tumbler lid',
    element: 'Water',
    category: 'Desk & Home Object',
    priceRangeUsd: '$52',
    material: 'Borosilicate Hand-Blown Glass',
    whyItWorks: 'Reflective curved glass introduces fluid Water energy without visual clutter.',
    status: 'coming-soon',
  },
  {
    id: 'water-obsidian-bracelet',
    title: 'Matte Black Obsidian & Silver Spacer Bracelet',
    subtitle: '6mm low-profile stone beads for understated daily wear',
    element: 'Water',
    category: 'Wearable Accessory',
    priceRangeUsd: '$45',
    material: 'Natural Matte Obsidian & Sterling Silver',
    whyItWorks: 'Deep ink tone channels calm focus, emotional stillness, and strategic clarity.',
    status: 'coming-soon',
  },
];

export function getCuratedObjectsByElement(element: FiveElement): CuratedObject[] {
  return CURATED_OBJECTS.filter((item) => item.element === element);
}
