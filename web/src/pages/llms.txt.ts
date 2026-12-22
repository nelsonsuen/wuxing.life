import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, CONTENT_PILLARS } from '@/config/site';
import { WALLPAPER_ARCHETYPE_LIST } from '@/data/wallpaperArchetypes';
import { ARCHETYPES } from '@/utils/archetypes';

/**
 * Dynamic /llms.txt endpoint for Generative Engine Optimization (GEO).
 * Excludes draft essays cleanly so AI engines only index published canon.
 * Strictly 100% natural English with dynamic archetype registry sync.
 */
export const GET: APIRoute = async () => {
  const posts = (await getCollection('journal', ({ data }) => data.draft !== true)).sort(
    (a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf()
  );

  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    '> wuxing.life is an independent modern Eastern minimalist design studio that translates traditional 24 Solar Term and Five-Element (Wuxing) philosophy into contemporary color palettes, tactile materials, spatial guides, and free 1290x2796 abstract oil-and-ink lockscreen editions—strictly cultural and spatial design study, never predictive fortune-telling.',
    '',
    '## About Our Framework',
    '- **Five Elements (Wuxing)**: Wood, Fire, Earth, Metal, and Water are treated as a 2,000-year-old Chinese framework of shifting seasonal and spatial phases—applied to modern interiors, tactile materials, color temperature, and daily routines.',
    '- **Auditable Calculation Engine**: Uses exact 12-Jie astronomical solar ecliptic longitude transitions (Jean Meeus Chapter 25) and a transparent 8.0-point hidden-stem formula (6.0-point 3-pillar fallback when birth time is omitted), with zero black-box seasonal multipliers and client-side privacy.',
    '- **Modern Feng Shui & Spatial Design**: Translates spatial sightlines, warm/cool lighting, and honest materials (walnut, terracotta, travertine, brushed brass, rippled glass) for contemporary homes—cultural and spatial study only, not predictive or superstitious.',
    '',
    '## Core Pages',
    `- [Home — Five-Element Lockscreen Studio](${SITE.url}/): Live four-timezone 24 Solar Term moment clock, personal birth-date 5x5 archetype lockscreen generator (free 1290x2796 WebP/PNG export, no email required), Five-Element tactile overview, spatial guide, and Solar Term Letter.`,
    `- [Five Elements Calculator](${SITE.url}/calculator): Full client-side Four Pillars (and 3-pillar unknown-hour) elemental balance calculator with hidden-stem percentages, visible surface counts, and non-superstitious material and daily routine recommendations.`,
    `- [Calculation & Material Methodology](${SITE.url}/methodology): Complete specification of our Jean Meeus solar-term astronomy, 8.0/6.0 hidden-stem weighting, Pure-Plate diagonal rules, late-Zi sect=2 convention, 1,000-date parity verification, and Five-Element material matrix.`,
    `- [Philosophy](${SITE.url}/philosophy): Core studio principles (cultural not predictive, material honesty, dynamic balance) and Five-Phase color, material, and scent reference.`,
    `- [The Journal](${SITE.url}/journal): Editorial essays on Wuxing (Five Elements), modern minimalist Feng Shui, and seasonal routines.`,
    `- [Ten Day Master Archetypes](${SITE.url}/reading): Directory of the ten Yang and Yin Day Master signatures across Wood, Fire, Earth, Metal, and Water.`,
    '',
    '## 25 Five-Element Archetypes (5x5 Primary x Secondary Matrix)',
    ...WALLPAPER_ARCHETYPE_LIST.map((entry) => {
      const pairing =
        entry.primary === entry.secondary
          ? `${entry.primary} Day Master (Pure-Plate diagonal)`
          : `${entry.primary} Day Master paired with ${entry.secondary}`;
      return `- **${entry.name}** (\`${entry.key}\`, slug: \`${entry.slug}\`): ${pairing} — Guide: ${SITE.url}/reading/${entry.readingSlug}`;
    }),
    '',
    '## Ten Day Master Reading Guides',
    ...ARCHETYPES.map(
      (arch) =>
        `- [${arch.name} (${arch.polarity} ${arch.element})](${SITE.url}/reading/${arch.slug}): ${arch.tagline}.`
    ),
    '',
    '## Content Pillars',
    ...CONTENT_PILLARS.map((p) => `- **${p.label}**: ${p.description}`),
    '',
    '## Published Journal Essays',
    ...(posts.length > 0
      ? posts.map(
          (post) =>
            `- [${post.data.title}](${SITE.url}/journal/${post.data.slug ?? post.id}): ${post.data.definition}`
        )
      : ['- New seasonal essays are in preparation. Subscribe via the Solar Term Letter on the homepage.']),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
