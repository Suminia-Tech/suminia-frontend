import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { BlogArticleScreen, articleMetadata, articlePath, fetchBlogArticle } from '@/modules/blog';
import { env } from '@/shared/config/env';

type Params = Promise<{ slug: string }>;

/* Next comparte la respuesta entre generateMetadata y la pagina: el articulo
   se pide una sola vez por visita. */
const load = async (slug: string) => {
  const result = await fetchBlogArticle(slug);
  if (result.status === 404) notFound();
  /* Sin respuesta del backend no se responde 404: un buscador que lo lea
     sacaria el articulo del indice por una caida pasajera. */
  if (!result.data) throw new Error('El blog no respondió.');
  /* Una direccion anterior del articulo: 301 a la actual, para no perder
     los enlaces ni lo ganado en buscadores. */
  if (result.data.redirectTo) permanentRedirect(articlePath(result.data.redirectTo));
  if (!result.data.article) notFound();
  return result.data.article;
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const article = await load((await params).slug);
  return articleMetadata(article, env.siteUrl);
}

export const revalidate = 60;

export default async function BlogArticlePage({ params }: { params: Params }) {
  const article = await load((await params).slug);
  return <BlogArticleScreen article={article} siteUrl={env.siteUrl} />;
}
