'use client';

import type { ReactNode } from 'react';

import { ContactButton } from '@/modules/site';
import { CookieBar, SiteFooter } from '@/shared/ui';

import { SiteHeader } from './SiteHeader';

/* El chasis del sitio publico y de la tienda: cabecera, contenido, pie, aviso de
   cookies y contacto. Sustituye al Layout6 de la plantilla.

   Vive en app/ y no en un modulo porque la cabecera reune piezas de varios
   —sesion, carrito, avisos, sedes, categorias—. */
export const SiteShell = ({ children }: { children: ReactNode }) => (
  <>
    <SiteHeader />
    {children}
    <SiteFooter />
    <ContactButton />
    <CookieBar />
  </>
);

export default SiteShell;
