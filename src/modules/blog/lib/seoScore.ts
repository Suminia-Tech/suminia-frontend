import type { ArticleContent } from '../model/blog.types';

/* El puntaje SEO del editor: una lista de comprobaciones que se cumplen o no,
   y el porcentaje que se cumple.

   No pretende adivinar como posiciona Google. Revisa lo que si depende de
   quien escribe y se olvida facil: un titulo de buscador que no se corte, una
   descripcion que no quede vacia, la palabra clave donde se lee primero,
   texto alternativo en las imagenes. Cada comprobacion dice que falta, no
   solo que falla.

   Es orientativo: no impide publicar. */

export interface SeoCheck {
  key: string;
  label: string;
  ok: boolean;
  /** Que hacer cuando no se cumple. */
  hint: string;
}

export interface SeoResult {
  score: number;
  checks: SeoCheck[];
}

const normalize = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/* Texto plano del HTML, sin <style> ni etiquetas. Con expresiones y no con
   DOMParser para que la funcion siga siendo pura y se pueda usar fuera del
   navegador. */
const plainText = (html: string): string =>
  html
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const countWords = (text: string): number => (text ? text.split(' ').length : 0);

const firstParagraph = (html: string): string => {
  const match = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(
    html.replace(/<style\b[\s\S]*?<\/style\s*>/gi, ''),
  );
  return match ? plainText(match[1]) : '';
};

const headings = (html: string): string[] =>
  Array.from(html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi), (m) => plainText(m[1]));

const imagesWithoutAlt = (html: string): number =>
  Array.from(html.matchAll(/<img\b[^>]*>/gi)).filter(
    ([tag]) => !/\balt\s*=\s*("[^"]+"|'[^']+')/i.test(tag),
  ).length;

export const MIN_WORDS = 600;

export const scoreArticle = (content: ArticleContent, slug: string): SeoResult => {
  const seoTitle = content.seo.title || content.title;
  const description = content.seo.description || content.excerpt;
  const keyword = normalize(content.seo.focusKeyword);
  const text = plainText(content.html);
  const words = countWords(text);
  const h2 = headings(content.html);
  const has = (value: string) => keyword !== '' && normalize(value).includes(keyword);

  const checks: SeoCheck[] = [
    {
      key: 'title',
      label: 'Título para buscadores de 30 a 60 caracteres',
      ok: seoTitle.length >= 30 && seoTitle.length <= 60,
      hint:
        seoTitle.length < 30
          ? `Tiene ${seoTitle.length} caracteres: un título corto desaprovecha el espacio del resultado.`
          : `Tiene ${seoTitle.length} caracteres: Google corta lo que pasa de 60.`,
    },
    {
      key: 'description',
      label: 'Descripción de 120 a 160 caracteres',
      ok: description.length >= 120 && description.length <= 160,
      hint:
        description.length === 0
          ? 'Sin descripción, Google toma un fragmento cualquiera del texto.'
          : `Tiene ${description.length} caracteres.`,
    },
    {
      key: 'keyword',
      label: 'Palabra clave principal definida',
      ok: keyword !== '',
      hint: 'Escribe la búsqueda por la que quieres que encuentren el artículo.',
    },
    {
      key: 'keyword-title',
      label: 'La palabra clave está en el título',
      ok: has(seoTitle),
      hint: 'Inclúyela en el título, idealmente al principio.',
    },
    {
      key: 'keyword-description',
      label: 'La palabra clave está en la descripción',
      ok: has(description),
      hint: 'Google la resalta en negrilla cuando coincide con la búsqueda.',
    },
    {
      key: 'keyword-intro',
      label: 'La palabra clave está en el primer párrafo',
      ok: has(firstParagraph(content.html)),
      hint: 'Mencionarla al comienzo confirma de qué trata el artículo.',
    },
    {
      key: 'keyword-slug',
      label: 'La palabra clave está en la URL',
      ok: keyword !== '' && slug.includes(keyword.replace(/[^a-z0-9]+/g, '-')),
      hint: 'Ajusta la URL para que la contenga.',
    },
    {
      key: 'keyword-heading',
      label: 'La palabra clave está en algún subtítulo (H2)',
      ok: h2.some(has),
      hint: 'Úsala en al menos uno de los subtítulos.',
    },
    {
      key: 'length',
      label: `Al menos ${MIN_WORDS} palabras`,
      ok: words >= MIN_WORDS,
      hint: `Tiene ${words} palabras.`,
    },
    {
      key: 'headings',
      label: 'Dos o más subtítulos (H2)',
      ok: h2.length >= 2,
      hint: 'Los subtítulos ordenan la lectura y arman el índice del artículo.',
    },
    {
      key: 'cover',
      label: 'Portada con texto alternativo',
      ok: Boolean(content.cover?.url && content.cover.alt),
      hint: 'La portada es la imagen que se ve al compartir el artículo.',
    },
    {
      key: 'alt',
      label: 'Todas las imágenes tienen texto alternativo',
      ok: imagesWithoutAlt(content.html) === 0,
      hint: `${imagesWithoutAlt(content.html)} sin el atributo alt.`,
    },
  ];

  const passed = checks.filter((check) => check.ok).length;
  return { score: Math.round((passed / checks.length) * 100), checks };
};

/* El tono del numero: el mismo vocabulario de status-pill. */
export const scoreTone = (score: number): 'success' | 'neutral' | 'danger' =>
  score >= 80 ? 'success' : score >= 50 ? 'neutral' : 'danger';
