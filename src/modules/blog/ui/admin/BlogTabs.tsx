'use client';

import { isSuperuser } from '@/shared/lib/permissions';
import { PageTabs } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

/* Articulos y editores son dos pestañas de la misma entrada del menu. La de
   editores solo existe para el superusuario, que es quien da las cuentas. */
export const BlogTabs = ({ active }: { active: 'articles' | 'editors' }) => {
  const user = useAppSelector((state) => state.auth.user);
  if (!isSuperuser(user)) return null;

  return (
    <PageTabs
      label='Secciones del blog'
      active={active}
      tabs={[
        { key: 'articles', label: 'Artículos', href: '/admin/blog' },
        { key: 'editors', label: 'Editores', href: '/admin/blog/editors' },
      ]}
    />
  );
};

export default BlogTabs;
