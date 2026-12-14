'use client';

import type { ReactNode } from 'react';

import { AreaGuard, getHomePath } from '@/modules/auth';
import { useAppSelector } from '@/store/hooks';

import SidebarShell from '../_shell/SidebarShell';
import { ADMIN_SIDEBAR } from './_nav';

/* Area del personal interno de Suminia.

   Mismo chasis que el proveedor: el trabajo se parece —un panel con listados
   que se recorren a diario— y no habia razon para que se navegara distinto.

   A diferencia del proveedor y del comprador, no pertenece a ninguna empresa:
   por eso aqui no hay "mi empresa" ni "mi equipo".

   AreaGuard manda a otra parte a quien no es personal interno. No es la
   barrera de seguridad —esa la pone el backend con 403 en cada endpoint— sino
   lo que evita pintar un panel ajeno que despues se llenaria de errores. */
const AdminLayout = ({ children }: { children: ReactNode }) => {
  /* El inicio del area es el de cada quien: para el editor del blog, la lista
     de articulos y no el resumen de la operacion, que no puede leer. */
  const user = useAppSelector((state) => state.auth.user);
  const homeHref = user ? getHomePath(user) : '/admin';

  return (
    <AreaGuard area='admin'>
      <SidebarShell groups={ADMIN_SIDEBAR} homeHref={homeHref}>
        {children}
      </SidebarShell>
    </AreaGuard>
  );
};

export default AdminLayout;
