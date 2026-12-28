import type { Metadata } from 'next';

import { ProductsSection } from '@/app/_site/ProductsSection';
import { SiteShell } from '@/app/_site/SiteShell';
import { BuyersPage } from '@/modules/site';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Compradores',
  description:
    'Cómo crear una cuenta de comprador en Suminia, completar la verificación y consultar precios de medicamentos, dispositivos e insumos médicos.',
  alternates: { canonical: `${env.siteUrl}/for-buyers` },
};

export default function ForBuyersRoute() {
  return (
    <SiteShell>
      <BuyersPage products={<ProductsSection />} />
    </SiteShell>
  );
}
