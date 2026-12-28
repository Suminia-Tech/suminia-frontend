'use client';

import Link from 'next/link';

import { SectionHead, SiteIcon } from '@/shared/ui';

import { useGetLatestBlogArticlesQuery } from '../../api/blogApi';
import { articlePath } from '../../lib/blogPaths';

/* Los tres ultimos articulos del blog, al pie de la portada: el mas reciente en
   grande y los otros dos a su lado.

   Sin articulos publicados, o si el backend no responde, la seccion no se
   pinta: una cabecera sobre el vacio se lee como un error. */
const LIMIT = 3;

export const HomeNews = () => {
  const { data } = useGetLatestBlogArticlesQuery(LIMIT);
  const articles = data?.data.data ?? [];

  if (articles.length === 0) return null;

  return (
    <>
      <SectionHead title='Actualidad del sector salud'>
        <Link className='site-link' href='/blog'>
          Ver blog <SiteIcon name='arrow' />
        </Link>
      </SectionHead>
      <div className='home-news'>
        {articles.map((article) => (
          <Link key={article.slug} href={articlePath(article.slug)}>
            <figure>
              {article.cover && (
                /* eslint-disable-next-line @next/next/no-img-element --
                   imagen de S3 ya optimizada por el backend. */
                <img src={article.cover.url} alt={article.cover.alt} loading='lazy' />
              )}
            </figure>
            <div>
              <h3>{article.title}</h3>
              <small>{article.readingMinutes} min de lectura</small>
              <span className='home-news-read'>
                Leer artículo <SiteIcon name='arrow' />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
};

export default HomeNews;
