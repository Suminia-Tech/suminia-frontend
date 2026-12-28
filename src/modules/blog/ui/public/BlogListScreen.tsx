import Link from 'next/link';

import { formatDateTime } from '@/shared/lib/dates';

import { articlePath, categoryPath } from '../../lib/blogPaths';
import type { PublicArticleCard, PublicArticleList } from '../../model/blog.types';

/* La portada del blog y las paginas de categoria: el articulo mas reciente en
   grande y los demas en rejilla. El orden, la paginacion y las categorias los da
   el backend; esta pantalla se pinta en el servidor. */

interface BlogListScreenProps {
  list: PublicArticleList | null;
  /** Nombre de la categoria abierta, o null en la portada. */
  category: string | null;
  categories: string[];
}

const pageHref = (category: string | null, page: number): string => {
  const base = category ? categoryPath(category) : '/blog';
  return page > 1 ? `${base}?page=${page}` : base;
};

const Cover = ({ article, eager }: { article: PublicArticleCard; eager?: boolean }) => (
  <figure>
    {article.cover?.url && (
      /* eslint-disable-next-line @next/next/no-img-element --
         imagen de S3 ya optimizada por el backend. */
      <img src={article.cover.url} alt={article.cover.alt} loading={eager ? 'eager' : 'lazy'} />
    )}
  </figure>
);

const Meta = ({ article }: { article: PublicArticleCard }) => (
  <small>
    {[article.category, formatDateTime(article.publishedAt), `${article.readingMinutes} min de lectura`]
      .filter(Boolean)
      .join(' · ')}
  </small>
);

export const BlogListScreen = ({ list, category, categories }: BlogListScreenProps) => {
  const articles = list?.data ?? [];
  const meta = list?.meta;
  /* El destacado, solo en la primera pagina: en la segunda ya no es el ultimo. */
  const [lead, ...others] = articles;
  const hasLead = Boolean(lead) && (meta?.page ?? 1) === 1;
  const items = hasLead ? others : articles;

  return (
    <div className='site-ui site-page site-width blog-home'>
      <h1>{category ?? 'Blog de Suminia'}</h1>
      <p className='site-section-lead'>
        {category
          ? `Artículos de Suminia sobre ${category.toLowerCase()}.`
          : 'Guías, normatividad y novedades del abastecimiento de medicamentos e insumos médicos.'}
      </p>

      {categories.length > 0 && (
        <nav className='site-filters' aria-label='Categorías del blog'>
          <Link href='/blog' aria-current={category === null ? 'page' : undefined}>
            Todos
          </Link>
          {categories.map((name) => (
            <Link
              key={name}
              href={categoryPath(name)}
              aria-current={category === name ? 'page' : undefined}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}

      {articles.length === 0 && (
        <div className='site-surface'>
          <h2>{list ? 'Todavía no hay artículos publicados' : 'El blog no está disponible'}</h2>
          <p className='site-section-lead'>
            {list
              ? 'Estamos preparando contenido para esta sección.'
              : 'No fue posible cargar los artículos. Intenta de nuevo en unos minutos.'}
          </p>
        </div>
      )}

      {hasLead && (
        <Link href={articlePath(lead.slug)} className='blog-lead'>
          <Cover article={lead} eager />
          <div>
            <h2>{lead.title}</h2>
            <p>{lead.excerpt}</p>
            <Meta article={lead} />
          </div>
        </Link>
      )}

      {items.length > 0 && (
        <div className={`blog-items${items.length === 4 ? ' is-four' : ''}`}>
          {items.map((article) => (
            <Link key={article.slug} href={articlePath(article.slug)}>
              <Cover article={article} />
              <h3>{article.title}</h3>
              <p>{article.excerpt}</p>
              <Meta article={article} />
            </Link>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <nav className='blog-pages' aria-label='Páginas del blog'>
          {meta.page > 1 ? (
            <Link href={pageHref(category, meta.page - 1)} className='site-btn is-secondary'>
              Anterior
            </Link>
          ) : (
            <span />
          )}
          <span>
            Página {meta.page} de {meta.totalPages}
          </span>
          {meta.page < meta.totalPages ? (
            <Link href={pageHref(category, meta.page + 1)} className='site-btn is-secondary'>
              Siguiente
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
};

export default BlogListScreen;
