import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, CONTENT_PILLARS } from '@/config/site';

/**
 * Dynamic /llms.txt endpoint for Generative Engine Optimization (GEO).
 * Excludes draft essays cleanly so AI engines only index published canon.
 */
export const GET: APIRoute = async () => {
  const posts = (await getCollection('journal', ({ data }) => data.draft !== true)).sort(
    (a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf()
  );

  const lines: string[] = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    '## About Our Framework',
    '- **Five Elements (Wuxing / 五行)**: Wood, Fire, Earth, Metal, and Water are treated as a 2,000-year-old Chinese framework of shifting seasonal and spatial phases—applied to modern interiors, materials, and daily routines.',
    '- **Five-Element Chart Calculator**: Uses exact 24 Solar Term astronomical longitude boundaries and weighted hidden stems with graceful 3-pillar support when birth time is unknown.',
    '- **Modern Feng Shui**: Translates spatial sightlines, light temperature, and tactile materials for contemporary homes—cultural and spatial study only, not predictive or superstitious.',
    '',
    '## Core Pages',
    `- [Home](${SITE.url}/): Five-element live moment tool, plain-English overview, spatial study, generating cycle, and Solar Term Letter.`,
    `- [Five Elements Calculator](${SITE.url}/calculator): Full four-pillar element balance calculator.`,
    `- [Ten Archetypes](${SITE.url}/reading): Overview of the ten Day Master patterns.`,
    `- [The Journal](${SITE.url}/journal): Essays on Five Elements, modern Feng Shui, and Eastern living.`,
    `- [Philosophy](${SITE.url}/philosophy): Core framework and methodology.`,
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
      : ['- First issue opens in January. Subscribe via the Solar Term Letter on the homepage.']),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
