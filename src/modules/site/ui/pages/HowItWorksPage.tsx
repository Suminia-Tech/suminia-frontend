import Link from 'next/link';

import { COMMERCIAL_COMMITMENTS_PATH } from '@/shared/config/legal';
import { SITE_PATHS } from '@/shared/config/site';
import { SiteIcon } from '@/shared/ui';

import { ReviewFile } from '../common/ReviewFile';
import { ProcessFlow } from './ProcessFlow';

export const HowItWorksPage = () => (
  <div className='site-ui site-page site-width'>
    <section className='site-intro'>
      <div>
        <h1>¿Cómo funciona Suminia?</h1>
        <p className='site-section-lead'>
          Revisamos los documentos del proveedor y los soportes del producto. El proveedor prepara y
          despacha el pedido directamente al comprador.
        </p>
        <div className='site-actions'>
          <Link className='site-btn' href={SITE_PATHS.suppliers}>
            Para proveedores <SiteIcon name='arrow' />
          </Link>
          <Link className='site-btn is-secondary' href={SITE_PATHS.buyers}>
            Para compradores
          </Link>
        </div>
      </div>
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada */}
        <img
          src='/assets/images/site/instruments.webp'
          alt='Tensiómetro, fonendoscopio y tubos de laboratorio'
        />
      </figure>
    </section>

    <section className='site-block site-surface'>
      <ProcessFlow />
    </section>

    <section className='site-block home-split is-reversed'>
      <ReviewFile />
      <div>
        <h2>Qué revisamos antes de publicar</h2>
        <p className='site-section-lead'>
          Cada producto pasa por tres comprobaciones antes de aparecer en el catálogo.
        </p>
      </div>
    </section>

    <section className='site-block site-columns'>
      <h2>Compromisos comerciales</h2>
      <div>
        <p>
          El proveedor acepta condiciones sobre prueba de entrega, devoluciones, precios, lotes y relación
          comercial con la institución.
        </p>
        <Link className='site-btn is-secondary' href={COMMERCIAL_COMMITMENTS_PATH}>
          Leer los compromisos comerciales <SiteIcon name='arrow' />
        </Link>
      </div>
    </section>
  </div>
);

export default HowItWorksPage;
