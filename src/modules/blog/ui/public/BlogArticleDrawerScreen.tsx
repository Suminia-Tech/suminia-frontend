import type { PublicArticle } from '../../model/blog.types';
import { ArticleView } from './ArticleView';
import { BlogCard } from './BlogCard';

/* El articulo dentro del panel lateral: el mismo ArticleView de la pagina
   completa, con los relacionados al pie. El panel lo pone el layout de la
   ruta, para que no se monte dos veces —primero con el esqueleto y luego con
   el articulo— y no repita la entrada.

   Los datos estructurados no van aqui: los lee un buscador, y un buscador
   siempre recibe la pagina completa. */
export const BlogArticleDrawerScreen = ({ article }: { article: PublicArticle }) => (
  <>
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
  </>
);

export default BlogArticleDrawerScreen;
