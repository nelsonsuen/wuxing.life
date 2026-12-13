import type { APIRoute } from 'astro';
import { SITE } from '@/config/site';

export const GET: APIRoute = () => {
  if (SITE.isPreview) {
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /methodology',
    'Disallow: /about',
    'Disallow: /privacy',
    'Disallow: /v2',
    '',
    '# Welcome AI search & answer engines for GEO indexing',
    'User-agent: GPTBot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    '',
    'User-agent: anthropic-ai',
    'Allow: /',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    '',
    `Sitemap: ${SITE.url}/sitemap-index.xml`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
