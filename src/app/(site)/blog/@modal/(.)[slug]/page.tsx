import { permanentRedirect } from 'next/navigation';

import { BlogArticleDrawerScreen, articlePath, fetchBlogArticle } from '@/modules/blog';

type Params = Promise<{ slug: string }>;

export const revalidate = 60;

/* El articulo dentro del panel. Una direccion anterior se redirige a la
   actual, igual que en la pagina completa; si el articulo ya no existe, se
   dice dentro del panel en vez de sacar al lector de la lista. */
export default async function ArticleDrawerPage({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await fetchBlogArticle(slug);

  if (result.data?.redirectTo) permanentRedirect(articlePath(result.data.redirectTo));

  const article = result.data?.article;
  if (!article) {
    return (
      <div className='blog-drawer-empty'>
        <h2>El artículo no está disponible</h2>
        <p className='font-light'>
          {result.status === 0
            ? 'No fue posible cargar el artículo. Intenta de nuevo en un momento.'
            : 'Es posible que haya sido retirado o que la dirección haya cambiado.'}
        </p>
      </div>
    );
  }

  return <BlogArticleDrawerScreen article={article} />;
}
