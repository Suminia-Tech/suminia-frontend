import Link from 'next/link';
import { ArrowLeft } from 'react-feather';

import { articleJsonLd, serializeJsonLd } from '../../lib/articleSeo';
import type { PublicArticle } from '../../model/blog.types';
import { ArticleView } from './ArticleView';
import { BlogCard } from './BlogCard';

/* La pagina de un articulo: el articulo, sus datos estructurados y tres
   relacionados de la misma categoria. Se pinta en el servidor.

   En la vista previa se avisa arriba que no es la version publicada, para que
   nadie la tome por definitiva al recibir el enlace. */

interface BlogArticleScreenProps {
  article: PublicArticle;
  siteUrl: string;
  preview?: boolean;
}

export const BlogArticleScreen = ({ article, siteUrl, preview = false }: BlogArticleScreenProps) => (
  <section className='section-b-space blog-article-page'>
    {!preview && (
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd(article, siteUrl)) }}
      />
    )}

    <div className='container-fluid-lg'>
      {preview ? (
        <div className='alert alert-warning blog-preview-notice'>
          Vista previa del borrador. Esta versión no está publicada y el enlace vence en una hora.
        </div>
      ) : (
        <Link href='/blog' className='blog-back-link'>
          <ArrowLeft size={15} />
          Blog
        </Link>
      )}

      <ArticleView article={article} />

      {article.related.length > 0 && (
        <aside className='blog-related'>
          <h2>Artículos relacionados</h2>
          <div className='blog-grid'>
            {article.related.map((related) => (
              <BlogCard key={related.slug} article={related} />
            ))}
          </div>
        </aside>
      )}
    </div>
  </section>
);

export default BlogArticleScreen;
