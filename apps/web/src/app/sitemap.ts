import type { MetadataRoute } from 'next';

const SITE_URL = 'https://cognimesh.alokasys.com';

export const dynamic = 'force-static';

const ROUTES = [
  { path: '/login', priority: 1, changeFrequency: 'weekly' as const },
  { path: '/register', priority: 0.6, changeFrequency: 'monthly' as const },
  { path: '/register/student', priority: 0.6, changeFrequency: 'monthly' as const },
  { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' as const },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return ROUTES.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
