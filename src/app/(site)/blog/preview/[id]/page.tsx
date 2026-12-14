import type { Metadata } from 'next';

import { BlogArticleScreen, articleMetadata, fetchBlogPreview } from '@/modules/blog';
import { env } from '@/shared/config/env';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
};

/* El borrador con el diseño de la web, para quien tenga el enlace firmado.
   Siempre fresco y nunca indexado. */
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);
  const { data } = await fetchBlogPreview(id, token ?? '');
  if (!data) return { title: 'Vista previa', robots: { index: false, follow: false } };
  return articleMetadata(data, env.siteUrl, { preview: true });
}

export default async function BlogPreviewPage({ params, searchParams }: Props) {
  const [{ id }, { token }] = await Promise.all([params, searchParams]);
  const { data } = await fetchBlogPreview(id, token ?? '');

  if (!data) {
    return (
      <section className='section-b-space'>
        <div className='container-fluid-lg'>
          <div className='catalog-empty'>
            <h5>El enlace de vista previa no es válido o ya venció</h5>
            <p className='font-light'>
              Los enlaces de vista previa duran una hora. Solicita uno nuevo desde el editor.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return <BlogArticleScreen article={data} siteUrl={env.siteUrl} preview />;
}
