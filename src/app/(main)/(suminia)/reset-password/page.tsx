import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SiteShell } from '@/app/_site/SiteShell';
import { ResetPasswordScreen } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Restablecer contraseña',
};

export default function ResetPasswordPage() {
  return (
    <SiteShell>
      {/* useSearchParams necesita un limite de Suspense para no forzar el
          renderizado dinamico de toda la ruta. */}
      <Suspense fallback={null}>
        <ResetPasswordScreen />
      </Suspense>
    </SiteShell>
  );
}
