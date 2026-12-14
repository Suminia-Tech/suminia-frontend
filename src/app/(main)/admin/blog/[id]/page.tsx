import type { Metadata } from 'next';

import { ArticleEditorScreen } from '@/modules/blog';

export const metadata: Metadata = {
  title: 'Editar artículo',
};

export default async function AdminBlogArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ArticleEditorScreen articleId={id} />;
}
