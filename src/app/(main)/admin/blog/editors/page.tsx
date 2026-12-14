import type { Metadata } from 'next';

import { BlogEditorsScreen } from '@/modules/blog';

export const metadata: Metadata = {
  title: 'Editores del blog',
  description: 'Cuentas de quien escribe en el blog de Suminia.',
};

export default function AdminBlogEditorsPage() {
  return <BlogEditorsScreen />;
}
