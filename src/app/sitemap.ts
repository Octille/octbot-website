import type { MetadataRoute } from 'next';
import { site } from '@/config/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/commands', '/changelog', '/privacy', '/terms', '/credits'].map((path) => ({ url: `${site.url}${path}` }));
}
