import type { MetadataRoute } from 'next';

import { env } from '@/shared/config/env';

/* Solo produccion se indexa. dev.suminia.io esta abierto sin contraseña y no
   puede aparecer en Google compitiendo con el sitio real. */
const PRODUCTION = 'https://suminia.io';

export default function robots(): MetadataRoute.Robots {
  if (env.siteUrl !== PRODUCTION) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/supplier', '/buyer', '/cart', '/checkout', '/blog/preview', '/blog/live-preview'],
    },
    sitemap: `${PRODUCTION}/sitemap.xml`,
  };
}
