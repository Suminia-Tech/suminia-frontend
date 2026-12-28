import type { Metadata } from 'next';

import { SiteShell } from '@/app/_site/SiteShell';
import { EcosystemPage } from '@/modules/site';
import { env } from '@/shared/config/env';

export const metadata: Metadata = {
  title: 'Ecosistema Suminia',
  description:
    'Las iniciativas que Suminia proyecta para el sector salud: Circular, Educación, Tech e Insights.',
  alternates: { canonical: `${env.siteUrl}/ecosystem` },
};

export default function EcosystemRoute() {
  return (
    <SiteShell>
      <EcosystemPage />
    </SiteShell>
  );
}
