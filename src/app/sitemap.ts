import type { MetadataRoute } from 'next';

import { articlePath, fetchBlogSitemap } from '@/modules/blog';
import { env } from '@/shared/config/env';
import { SITE_PATHS } from '@/shared/config/site';

/* El mapa del sitio para buscadores: las paginas publicas fijas y cada
   articulo del blog. Los articulos marcados "no mostrar en buscadores" ya
   vienen excluidos del backend. Se regenera cada cinco minutos. */
export const revalidate = 300;

const PAGES = [
  SITE_PATHS.buyers,
  SITE_PATHS.suppliers,
  SITE_PATHS.howItWorks,
  SITE_PATHS.ecosystem,
  SITE_PATHS.about,
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await fetchBlogSitemap();
  const site = env.siteUrl;

  return [
    { url: site, changeFrequency: 'daily', priority: 1 },
    { url: `${site}/catalog`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${site}/blog`, changeFrequency: 'daily', priority: 0.8 },
    ...PAGES.map((path) => ({
      url: `${site}${path}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...(data ?? []).map((entry) => ({
      url: `${site}${articlePath(entry.slug)}`,
      lastModified: entry.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
