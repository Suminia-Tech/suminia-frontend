import type { Metadata } from 'next';

import { SiteShell } from '@/app/_site/SiteShell';
import { SuppliersPage } from '@/modules/site';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Proveedores',
  description:
    'Cómo registrar tu empresa en Suminia, publicar tu portafolio y recibir órdenes de compra de instituciones y profesionales de la salud.',
  alternates: { canonical: `${env.siteUrl}/for-suppliers` },
};

export default function ForSuppliersRoute() {
  return (
    <SiteShell>
      <SuppliersPage />
    </SiteShell>
  );
}
