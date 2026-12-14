import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BlogListScreen, categoryFromSlug, categoryPath, fetchBlogList } from '@/modules/blog';
import { env } from '@/shared/config/env';

type Params = Promise<{ category: string }>;

/* Las categorias salen de la misma respuesta de la lista, que Next ya tiene
   en cache: no hace falta un endpoint aparte. */
const resolveCategory = async (slug: string): Promise<string | null> => {
  const { data } = await fetchBlogList({ page: 1, category: null });
  return categoryFromSlug(slug, data?.categories ?? []);
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const name = await resolveCategory((await params).category);
  if (!name) return { title: 'Blog' };
  return {
    title: `${name} · Blog`,
    description: `Artículos de Suminia sobre ${name.toLowerCase()}.`,
    alternates: { canonical: `${env.siteUrl}${categoryPath(name)}` },
  };
}

export const revalidate = 60;

export default async function BlogCategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ page?: string }>;
}) {
  const name = await resolveCategory((await params).category);
  if (!name) notFound();

  const { page } = await searchParams;
  const { data } = await fetchBlogList({ page: Math.max(1, Number(page) || 1), category: name });
  return <BlogListScreen list={data} category={name} categories={data?.categories ?? []} />;
}
