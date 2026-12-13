# wuxing.life — Phase 1 MVP (Astro 5 + React + Tailwind + MDX)

Editorial content & SEO/GEO site for **wuxing.life** (Five Elements, Feng Shui, and Eastern Wisdom), built for near-zero JS overhead, strong AI/search discoverability, and smooth Phase 2 (Affiliate) → Phase 3 (Shopify Dropshipping) expansion.

## Local Development

```powershell
cd web
npm.cmd install
npm.cmd run dev
```

Build & verify:

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview
```

## Architecture & Rollout Switches

- **Content Collections**: Add new English articles as `.mdx` files in `src/content/journal/`. Frontmatter automatically drives page meta tags, `Article` + `FAQPage` JSON-LD Schema, `/sitemap-index.xml`, `/rss.xml`, and `/llms.txt`.
- **Interactive Tool**: `src/utils/baziCalculator.ts` + `src/components/ElementCalculator.tsx` (exact 24 Solar Term boundaries via `lunar-javascript`, 3-pillar fallback when birth time is unknown, `localStorage` persistence).
- **Phase 2 / Phase 3 Flags**: Edit `src/config/features.ts` (`ENABLE_AFFILIATE`, `ENABLE_SHOP`, `SHOW_AFFILIATE_DISCLOSURE`) and populate URLs in `src/data/curatedObjects.ts`.

## Deploying with Aliyun Domain (`wuxing.life`)

Recommended for US/EU audience: **Cloudflare Pages** (free global CDN, no ICP filing required for overseas hosting).

1. Push this repository to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**:
   - **Root directory**: `web`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node version**: `20` or `22` (set env `NODE_VERSION=22`)
3. Add `wuxing.life` as a site in Cloudflare Free DNS to get your two Cloudflare Nameservers (e.g. `*.ns.cloudflare.com`).
4. In **Aliyun Console → Domain List → `wuxing.life` → Manage → Modify DNS (修改DNS)**: replace Aliyun's default nameservers with Cloudflare's two nameservers.
5. In Cloudflare Pages → **Custom domains**, bind `wuxing.life` and `www.wuxing.life` (auto-provisions HTTPS SSL).
6. Bonus: Enable **Cloudflare Email Routing** for free to forward `hello@wuxing.life` to your personal inbox.
