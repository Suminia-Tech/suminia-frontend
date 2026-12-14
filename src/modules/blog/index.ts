/* API publica del modulo blog. Fuera del modulo solo se importa de aqui. */

export { BlogArticlesScreen } from './ui/admin/BlogArticlesScreen';
export { ArticleEditorScreen } from './ui/admin/ArticleEditorScreen';
export { BlogEditorsScreen } from './ui/admin/BlogEditorsScreen';

export { ArticleView } from './ui/public/ArticleView';
export type { ArticleViewData } from './ui/public/ArticleView';
export { LivePreviewScreen } from './ui/public/LivePreviewScreen';

export type {
  ArticleContent,
  ArticleDetail,
  PublicArticle,
  PublicArticleCard,
  PublicArticleList,
} from './model/blog.types';

/* Blog publico: se pinta en el servidor. */
export { BlogListScreen } from './ui/public/BlogListScreen';
export { BlogArticleScreen } from './ui/public/BlogArticleScreen';
export { HomeNews } from './ui/public/HomeNews';
export { ArticleDrawer } from './ui/public/ArticleDrawer';
export { BlogArticleDrawerScreen } from './ui/public/BlogArticleDrawerScreen';
export { ArticleDrawerSkeleton } from './ui/public/ArticleDrawerSkeleton';
export {
  fetchBlogArticle,
  fetchBlogList,
  fetchBlogPreview,
  fetchBlogSitemap,
} from './api/blogPublic';
export { articleMetadata } from './lib/articleSeo';
export { articlePath, categoryFromSlug, categoryPath } from './lib/blogPaths';
