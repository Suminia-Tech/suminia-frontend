import type { Metadata } from 'next';

import type { PublicArticle } from '../model/blog.types';
import { articlePath } from './blogPaths';

/* Lo que leen Google y las redes de un articulo: las etiquetas de la pagina y
   los datos estructurados. Funciones puras; las paginas solo las llaman. */

const descriptionOf = (article: PublicArticle): string =>
  article.seo.description || article.excerpt;

const imageOf = (article: PublicArticle): string | null =>
  article.seo.ogImage || article.cover?.url || null;

export const articleMetadata = (
  article: PublicArticle,
  siteUrl: string,
  options: { preview?: boolean } = {},
): Metadata => {
  const url = `${siteUrl}${articlePath(article.slug)}`;
  const title = article.seo.title || article.title;
  const description = descriptionOf(article);
  const image = imageOf(article);

  return {
    title,
    description,
    alternates: { canonical: article.seo.canonical || url },
    /* La vista previa nunca se indexa, aunque el articulo si. */
    robots:
      options.preview || article.seo.noindex
        ? { index: false, follow: false }
        : { index: true, follow: true },
    openGraph: {
      type: 'article',
      url,
      title,
      description,
      siteName: 'Suminia',
      locale: 'es_CO',
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt,
      authors: article.authorName ? [article.authorName] : undefined,
      tags: article.tags,
      images: image ? [{ url: image, alt: article.cover?.alt ?? title }] : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
};

/* schema.org/BlogPosting: con el, Google puede mostrar la fecha, el autor y
   la imagen en el resultado. */
export const articleJsonLd = (article: PublicArticle, siteUrl: string) => {
  const url = `${siteUrl}${articlePath(article.slug)}`;
  const image = imageOf(article);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: descriptionOf(article),
    ...(image ? { image: [image] } : {}),
    datePublished: article.publishedAt ?? undefined,
    dateModified: article.updatedAt,
    ...(article.authorName ? { author: { '@type': 'Person', name: article.authorName } } : {}),
    publisher: {
      '@type': 'Organization',
      name: 'Suminia',
      logo: { '@type': 'ImageObject', url: `${siteUrl}/icon.svg` },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    ...(article.category ? { articleSection: article.category } : {}),
    ...(article.tags.length > 0 ? { keywords: article.tags.join(', ') } : {}),
    inLanguage: 'es-CO',
  };
};

/* JSON dentro de un <script>: `<` se escapa para que un titulo con
   "</script>" no cierre la etiqueta. */
export const serializeJsonLd = (value: unknown): string =>
  JSON.stringify(value).replace(/</g, '\\u003c');
