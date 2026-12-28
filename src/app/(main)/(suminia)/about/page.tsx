import type { Metadata } from 'next';

import { SiteShell } from '@/app/_site/SiteShell';
import { AboutPage } from '@/modules/site';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Quiénes somos',
  description:
    'Suminia es una empresa tecnológica que conecta proveedores y compradores del sector salud para hacer el abastecimiento más eficiente, transparente y competitivo.',
  alternates: { canonical: `${env.siteUrl}/about` },
};

export default function AboutRoute() {
  return (
    <SiteShell>
      <AboutPage />
    </SiteShell>
  );
}
