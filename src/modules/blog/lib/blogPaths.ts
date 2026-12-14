import { slugify } from './slugify';

/* Las URL del blog publico, en un solo sitio. Las categorias van en la ruta
   —/blog/category/guias— y no en un parametro: cada una es una pagina que
   un buscador puede indexar. */

export const articlePath = (slug: string): string => `/blog/${slug}`;

export const categoryPath = (category: string): string => `/blog/category/${slugify(category)}`;

/** La categoria cuyo nombre da esa ruta, o null si no existe. */
export const categoryFromSlug = (slug: string, categories: string[]): string | null =>
  categories.find((name) => slugify(name) === slug) ?? null;
