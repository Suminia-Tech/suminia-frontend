'use client';

import { usePathname } from 'next/navigation';

import { PageTabs } from '@/shared/ui';

/* Las dos pestañas de Perfil y seguridad: los datos de la persona y su contraseña.
   Cada una vive en su ruta dentro del area —/supplier/account/profile,
   /buyer/account/security— y se llega a ellas desde el menu del usuario, no
   desde el panel lateral, que es de la empresa. */
export const UserAccountTabs = ({ active }: { active: 'profile' | 'security' }) => {
  const pathname = usePathname();
  const base = pathname.replace(/\/(profile|security)$/, '');
  return (
    <PageTabs
      label='Perfil y seguridad'
      active={active}
      tabs={[
        { key: 'profile', label: 'Perfil', href: `${base}/profile` },
        { key: 'security', label: 'Seguridad', href: `${base}/security` },
      ]}
    />
  );
};

export default UserAccountTabs;
