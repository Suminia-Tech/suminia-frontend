import type { Metadata } from 'next';

import { BlogArticlesScreen } from '@/modules/blog';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Artículos del blog de Suminia.',
};

export default function AdminBlogPage() {
  return <BlogArticlesScreen />;
}
