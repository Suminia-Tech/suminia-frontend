import type { ArticleFilter, ArticleStatus, BlogTemplate } from '../model/blog.types';

export const ARTICLE_STATUS_LABEL: Record<ArticleStatus, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  scheduled: 'Programado',
};

/* Los tonos de `status-pill`: verde lo que esta en linea, ambar lo que espera
   su fecha, gris lo que nadie ve todavia. */
export const ARTICLE_STATUS_TONE: Record<ArticleStatus, string> = {
  draft: 'muted',
  published: 'success',
  scheduled: 'neutral',
};

export const ARTICLE_FILTERS: { key: ArticleFilter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'draft', label: 'Borradores' },
  { key: 'published', label: 'Publicados' },
  { key: 'scheduled', label: 'Programados' },
];

export const TEMPLATE_LABEL: Record<BlogTemplate, { name: string; description: string }> = {
  classic: {
    name: 'Clásica',
    description: 'Columna de lectura centrada, con la portada debajo del título.',
  },
  magazine: {
    name: 'Revista',
    description: 'Portada a todo el ancho con el título encima.',
  },
  guide: {
    name: 'Guía',
    description: 'Índice lateral con las secciones del artículo, para textos largos.',
  },
};
