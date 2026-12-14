import type { Metadata } from 'next';

import { BlogListScreen, fetchBlogList } from '@/modules/blog';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Guías, normatividad y novedades del abastecimiento de medicamentos e insumos médicos en Colombia.',
  alternates: { canonical: `${env.siteUrl}/blog` },
};

/* Se regenera cada minuto: un articulo recien publicado tarda como mucho eso
   en aparecer en la lista. */
export const revalidate = 60;

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const { data } = await fetchBlogList({ page: Math.max(1, Number(page) || 1), category: null });
  return <BlogListScreen list={data} category={null} categories={data?.categories ?? []} />;
}
