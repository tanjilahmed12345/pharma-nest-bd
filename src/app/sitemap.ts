import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/**
 * Static public routes only. The catalog is localStorage-seeded in the browser
 * until the Phase 2 database migration, so product and category URLs cannot be
 * enumerated server-side yet (tracked with P21: server catalog + generateMetadata).
 */
const routes: { path: string; changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly'; priority: number }[] = [
  { path: '/', changeFrequency: 'daily', priority: 1 },
  { path: '/shop', changeFrequency: 'daily', priority: 0.9 },
  { path: '/otc', changeFrequency: 'daily', priority: 0.8 },
  { path: '/rx', changeFrequency: 'daily', priority: 0.8 },
  { path: '/offers', changeFrequency: 'daily', priority: 0.7 },
  { path: '/upload-prescription', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/track-order', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/faq', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/about', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/login', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/register', changeFrequency: 'yearly', priority: 0.2 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return routes.map((r) => ({
    url: `${SITE_URL}${r.path === '/' ? '' : r.path}`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
