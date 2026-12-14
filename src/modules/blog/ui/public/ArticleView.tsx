import type { CSSProperties } from 'react';

import { formatDateTime } from '@/shared/lib/dates';

import type { ArticleCover, BlogTemplate, TocEntry } from '../../model/blog.types';
import { ReadingTime } from './ReadingTime';

/* Un articulo como lo ve la web, en cualquiera de sus tres plantillas.

   Lo usan la pagina publica, el enlace de vista previa y la vista previa en
   vivo del editor: la misma pieza en los tres sitios, para que lo que se ve
   al escribir sea exactamente lo que se publica.

   Sin estado ni efectos, para poder pintarse en el servidor. */

export interface ArticleViewData {
  title: string;
  excerpt: string;
  cover: ArticleCover | null;
  category: string | null;
  tags: string[];
  authorName: string;
  design: { template: BlogTemplate; accent: string };
  /** Ya limpio por el backend, con su CSS confinado a .article-html. */
  html: string;
  fonts: string[];
  toc: TocEntry[];
  readingMinutes: number;
  publishedAt: string | null;
}

const Byline = ({ article }: { article: ArticleViewData }) => {
  const date = formatDateTime(article.publishedAt);
  return (
    <p className='article-byline font-light'>
      {article.authorName && <span>{article.authorName}</span>}
      {date && <span>{date}</span>}
      <ReadingTime minutes={article.readingMinutes} />
    </p>
  );
};

const Cover = ({ cover, eager }: { cover: ArticleCover | null; eager?: boolean }) =>
  cover?.url ? (
    /* eslint-disable-next-line @next/next/no-img-element --
       las imagenes viven en S3 y ya llegan en WebP y a la medida. */
    <img
      className='article-cover'
      src={cover.url}
      alt={cover.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
    />
  ) : null;

const Toc = ({ toc }: { toc: TocEntry[] }) =>
  toc.length > 1 ? (
    <nav className='article-toc' aria-label='Contenido del artículo'>
      <span className='article-toc-title'>En este artículo</span>
      <ol>
        {toc.map((entry) => (
          <li key={entry.id}>
            <a href={`#${entry.id}`}>{entry.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  ) : null;

const Tags = ({ tags }: { tags: string[] }) =>
  tags.length > 0 ? (
    <ul className='article-tags'>
      {tags.map((tag) => (
        <li key={tag} className='chip'>
          {tag}
        </li>
      ))}
    </ul>
  ) : null;

export const ArticleView = ({ article }: { article: ArticleViewData }) => {
  const { template, accent } = article.design;
  const style = { '--article-accent': accent } as CSSProperties;

  const head = (
    <>
      {article.category && <span className='article-category'>{article.category}</span>}
      <h1 className='article-title'>{article.title || 'Sin título'}</h1>
      {article.excerpt && <p className='article-excerpt'>{article.excerpt}</p>}
      <Byline article={article} />
    </>
  );

  const body = (
    /* El HTML llega limpio del backend: sin scripts, sin manejadores de
       eventos y con el CSS confinado a este contenedor. */
    <div className='article-html' dangerouslySetInnerHTML={{ __html: article.html }} />
  );

  return (
    <article className={`blog-article template-${template}`} style={style}>
      {/* Las fuentes de Google que pidio el CSS del articulo. React las sube
          al <head> y no las repite. */}
      {article.fonts.map((href) => (
        <link key={href} rel='stylesheet' href={href} precedence='default' />
      ))}

      {template === 'magazine' ? (
        <>
          <header className='article-hero'>
            <Cover cover={article.cover} eager />
            <div className='article-hero-text'>{head}</div>
          </header>
          <div className='article-column'>
            {body}
            <Tags tags={article.tags} />
          </div>
        </>
      ) : template === 'guide' ? (
        <>
          <header className='article-column article-head'>{head}</header>
          <div className='article-guide'>
            <aside className='article-guide-aside'>
              <Toc toc={article.toc} />
            </aside>
            <div className='article-guide-main'>
              <Cover cover={article.cover} eager />
              {body}
              <Tags tags={article.tags} />
            </div>
          </div>
        </>
      ) : (
        <div className='article-column'>
          <header className='article-head'>{head}</header>
          <Cover cover={article.cover} eager />
          {body}
          <Tags tags={article.tags} />
        </div>
      )}
    </article>
  );
};

export default ArticleView;
