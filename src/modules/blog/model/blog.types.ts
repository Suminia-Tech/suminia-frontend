/* Contrato con el backend del blog (/blog/* y /public/blog*).

   Un articulo guarda su contenido dos veces: el borrador, que es lo que se
   edita y se guarda solo, y lo publicado, que es lo que ve la web. El panel
   solo maneja el borrador; publicar copia el borrador a lo publicado. */

export type BlogTemplate = 'classic' | 'magazine' | 'guide';

export type ArticleMode = 'html' | 'blocks';

export interface ArticleCover {
  url: string;
  alt: string;
}

export interface ArticleSeo {
  title: string;
  description: string;
  focusKeyword: string;
  ogImage: string;
  canonical: string;
  noindex: boolean;
}

export interface ArticleContent {
  title: string;
  excerpt: string;
  cover: ArticleCover | null;
  mode: ArticleMode;
  html: string;
  /* El modo bloques llega despues: el campo viaja desde ya. */
  blocks: unknown[];
  category: string | null;
  tags: string[];
  authorName: string;
  design: { template: BlogTemplate; accent: string };
  seo: ArticleSeo;
}

/* Como lo lee una persona: un publicado con fecha futura esta programado. */
export type ArticleStatus = 'draft' | 'published' | 'scheduled';

export type ArticleFilter = 'all' | ArticleStatus;

export interface ArticleListItem {
  id: string;
  slug: string;
  title: string;
  status: ArticleStatus;
  category: string | null;
  coverUrl: string | null;
  authorName: string;
  publishAt: string | null;
  updatedAt: string;
  hasUnpublishedChanges: boolean;
}

export interface ArticleDetail {
  id: string;
  slug: string;
  oldSlugs: string[];
  status: ArticleStatus;
  /** Ya salio alguna vez: desde entonces la URL no sigue al titulo. */
  everPublished: boolean;
  publishAt: string | null;
  publishedAt: string | null;
  version: number;
  updatedAt: string;
  updatedByName: string;
  draft: ArticleContent;
  hasUnpublishedChanges: boolean;
}

export interface BlogMeta {
  categories: string[];
  templates: BlogTemplate[];
  /** Quien puede firmar: editores del blog y superusuarios activos. */
  authors: string[];
}

export interface RevisionSummary {
  id: string;
  title: string;
  savedByName: string;
  createdAt: string;
}

export interface RevisionDetail extends RevisionSummary {
  snapshot: ArticleContent;
}

export interface TocEntry {
  id: string;
  text: string;
}

/** El HTML ya limpio y con el CSS confinado, como lo vera la web. */
export interface RenderedPreview {
  html: string;
  fonts: string[];
  toc: TocEntry[];
  words: number;
  error: string | null;
}

export interface BlogImage {
  url: string;
  url800: string;
  width: number;
  height: number;
}

export interface SaveArticleRequest {
  id: string;
  content: ArticleContent;
  slug?: string;
  version: number;
  overwrite?: boolean;
  forceRevision?: boolean;
}

export interface BlogEditor {
  id: string;
  name: string;
  email: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

/* --- Lo publico --- */

export interface PublicArticleCard {
  slug: string;
  title: string;
  excerpt: string;
  cover: ArticleCover | null;
  category: string | null;
  authorName: string;
  publishedAt: string | null;
  readingMinutes: number;
}

export interface PublicArticle {
  slug: string;
  title: string;
  excerpt: string;
  cover: ArticleCover | null;
  category: string | null;
  tags: string[];
  authorName: string;
  design: { template: BlogTemplate; accent: string };
  seo: ArticleSeo;
  html: string;
  fonts: string[];
  toc: TocEntry[];
  readingMinutes: number;
  publishedAt: string | null;
  updatedAt: string;
  related: PublicArticleCard[];
}

export interface PublicArticleList {
  data: PublicArticleCard[];
  meta: { page: number; limit: number; totalCount: number; totalPages: number };
  categories: string[];
}

export interface PublicArticleResult {
  article: PublicArticle | null;
  redirectTo: string | null;
}

export interface SitemapEntry {
  slug: string;
  updatedAt: string;
}
