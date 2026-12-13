import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const journal = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/journal' }),
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    summary: z.string(),
    cover: z.string().default('/images/optimized/journal-materials-1200.webp'),
    coverAlt: z.string().default('Natural mineral, timber, ceramic, and linen textures representing the Five Elements'),
    category: z.enum(['Five Elements', 'Feng Shui', 'Eastern Wisdom']),
    /** Optional functional guide tag (e.g. 'spatial' for homepage B3 "Read the spatial guide" gate) */
    guideType: z.enum(['spatial', 'elements', 'ritual', 'general']).optional(),
    elements: z.array(z.enum(['Wood', 'Fire', 'Earth', 'Metal', 'Water', 'All'])).default([]),
    readingTime: z.string(),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    author: z
      .object({
        name: z.string(),
        role: z.string().optional(),
      })
      .default({
        name: 'wuxing.life Editorial',
        role: 'Cultural & Spatial Research',
      }),
    /** 2-3 sentence quotable definition answer displayed at the top of the essay for SEO/GEO */
    definition: z.string(),
    keywords: z.array(z.string()).default([]),
    /** Structured FAQ items rendered in page + injected into FAQPage JSON-LD */
    faqs: z
      .array(
        z.object({
          question: z.string(),
          answer: z.string(),
        })
      )
      .default([]),
    /** Source citations & classical/modern references */
    references: z
      .array(
        z.object({
          title: z.string(),
          source: z.string(),
          url: z.string().optional(),
        })
      )
      .default([]),
  }),
});

export const collections = { journal };
