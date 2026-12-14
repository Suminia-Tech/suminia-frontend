import { publicFetch } from '@/shared/api/publicFetch';

import type {
  PublicArticle,
  PublicArticleList,
  PublicArticleResult,
  SitemapEntry,
} from '../model/blog.types';

/* El blog publico se lee desde el servidor de Next, no con RTK Query: tiene
   que llegar pintado para que los buscadores lo indexen. Ver publicFetch. */

export const fetchBlogList = (params: { page: number; category: string | null }) => {
  const query = new URLSearchParams({ page: String(params.page), limit: '12' });
  if (params.category) query.set('category', params.category);
  return publicFetch<PublicArticleList>(`/public/blog?${query.toString()}`);
};

export const fetchBlogArticle = (slug: string) =>
  publicFetch<PublicArticleResult>(`/public/blog/${encodeURIComponent(slug)}`);

/* La vista previa es siempre fresca: se abre para ver lo ultimo escrito. */
export const fetchBlogPreview = (id: string, token: string) =>
  publicFetch<PublicArticle>(
    `/public/blog/preview/${encodeURIComponent(id)}?token=${encodeURIComponent(token)}`,
    { revalidate: 0 },
  );

export const fetchBlogSitemap = () => publicFetch<SitemapEntry[]>('/public/blog-sitemap', { revalidate: 300 });
