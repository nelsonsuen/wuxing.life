/**
 * Feature flags controlling Phase 1 -> Phase 2 -> Phase 3 rollout.
 * Phase 1 (current): Content, SEO/GEO, Interactive Five Elements Calculator, Waitlist.
 * Phase 2: Enable Affiliate Picks (ENABLE_AFFILIATE = true).
 * Phase 3: Enable Dropshipping Curated Shop + Shopify Checkout (ENABLE_SHOP = true).
 */
export const FEATURES = {
  /** Phase 2: Render live affiliate links inside CuratedPick / ShopTheStory slots */
  ENABLE_AFFILIATE: false,
  /** Phase 3: Unlock /shop navigation, product pages, and slide-out cart drawer */
  ENABLE_SHOP: false,
  /** Show subtle "Shop (Soon)" preview indicator in header */
  SHOW_SHOP_TEASER: true,
  /** Show FTC affiliate disclosure banner on articles when affiliate links are active */
  SHOW_AFFILIATE_DISCLOSURE: false,
} as const;
