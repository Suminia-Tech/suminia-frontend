import Link from 'next/link';
import { FileText } from 'react-feather';

import { categoryPath } from '../../lib/blogPaths';
import type { PublicArticleList } from '../../model/blog.types';
import { BlogCard } from './BlogCard';

/* La portada del blog y la de cada categoria. Se pinta en el servidor.

   La paginacion va con enlaces y no con botones: cada pagina tiene su URL y
   un buscador puede recorrerlas. */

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

export const BlogListScreen = ({ list, category, categories }: BlogListScreenProps) => {
  const articles = list?.data ?? [];
  const meta = list?.meta;

  return (
    <section className='section-b-space blog-index'>
      <div className='container-fluid-lg'>
        <header className='blog-index-head'>
          <h1>{category ?? 'Blog'}</h1>
          <p className='font-light'>
            {category
              ? `Artículos de Suminia sobre ${category.toLowerCase()}.`
              : 'Guías, normatividad y novedades del abastecimiento de medicamentos e insumos médicos.'}
          </p>
        </header>

        {categories.length > 0 && (
          <nav className='page-tabs blog-index-categories' aria-label='Categorías del blog'>
            <Link href='/blog' className={category === null ? 'active' : undefined}>
              Todos
            </Link>
            {categories.map((name) => (
              <Link
                key={name}
                href={categoryPath(name)}
                className={category === name ? 'active' : undefined}
                aria-current={category === name ? 'page' : undefined}
              >
                {name}
              </Link>
            ))}
          </nav>
        )}

        {articles.length === 0 ? (
          <div className='catalog-empty'>
            <FileText size={30} />
            <h5>{list ? 'Todavía no hay artículos publicados' : 'El blog no está disponible'}</h5>
            <p className='font-light'>
              {list
                ? 'Vuelve pronto: estamos preparando contenido.'
                : 'No fue posible cargar los artículos. Intenta de nuevo en unos minutos.'}
            </p>
          </div>
        ) : (
          <div className='blog-grid'>
            {articles.map((article) => (
              <BlogCard key={article.slug} article={article} />
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <nav className='blog-pagination' aria-label='Páginas del blog'>
            {meta.page > 1 ? (
              <Link href={pageHref(category, meta.page - 1)} className='btn btn-outline-secondary btn-sm'>
                Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className='font-light'>
              Página {meta.page} de {meta.totalPages}
            </span>
            {meta.page < meta.totalPages ? (
              <Link href={pageHref(category, meta.page + 1)} className='btn btn-outline-secondary btn-sm'>
                Siguiente
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </section>
  );
};

export default BlogListScreen;
