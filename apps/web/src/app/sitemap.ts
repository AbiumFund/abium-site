import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';
import { DOC_SLUGS } from '@/lib/docs';
import { site } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/about', '/docs', '/api-reference', '/status', ...DOC_SLUGS.map((s) => `/docs/${s}`)].map((p) => ({ url: `${site.url}${p}` }));
}
