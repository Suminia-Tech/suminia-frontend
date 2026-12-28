import type { Metadata } from 'next';

import { SiteShell } from '@/app/_site/SiteShell';
import { HowItWorksPage } from '@/modules/site';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Cómo funciona Suminia',
  description:
    'Qué revisa Suminia antes de publicar un producto y cómo llega el pedido del proveedor al comprador.',
  alternates: { canonical: `${env.siteUrl}/how-it-works` },
};

export default function HowItWorksRoute() {
  return (
    <SiteShell>
      <HowItWorksPage />
    </SiteShell>
  );
}
