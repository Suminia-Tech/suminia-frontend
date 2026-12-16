import type { ReactNode } from 'react';

import { LogisticsDraftsProvider } from '@/modules/organizations';

/* Los borradores de los cuatro bloques sobreviven al pasar de una pantalla a
   otra porque el layout no se desmonta. */
export default function LogisticsLayout({ children }: { children: ReactNode }) {
  return (
    <div className='dashboard-profile'>
      <LogisticsDraftsProvider>{children}</LogisticsDraftsProvider>
    </div>
  );
}
