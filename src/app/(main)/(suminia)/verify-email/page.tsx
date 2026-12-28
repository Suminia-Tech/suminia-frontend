import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SiteShell } from '@/app/_site/SiteShell';
import { VerifyEmailScreen } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Verificar correo',
};

export default function VerifyEmailPage() {
  return (
    <SiteShell>
      {/* useSearchParams necesita un limite de Suspense para no forzar el
          renderizado dinamico de toda la ruta. */}
      <Suspense fallback={null}>
        <VerifyEmailScreen />
      </Suspense>
    </SiteShell>
  );
}
