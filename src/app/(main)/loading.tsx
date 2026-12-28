import { SiteShell } from '@/app/_site/SiteShell';
import { PageSkeleton } from '@/shared/ui';

/* Estas paginas montan su propio encabezado de tienda, de modo que mientras
   llegan se pinta el mismo encabezado con el esqueleto debajo: el menu no
   desaparece y el clic cambia de pantalla al instante. */
export default function Loading() {
  return (
    <SiteShell>
      <div className='store-page'>
        <div className='container'>
          <PageSkeleton variant='list' />
        </div>
      </div>
    </SiteShell>
  );
}
