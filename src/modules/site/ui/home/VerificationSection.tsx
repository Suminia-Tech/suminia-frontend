import Link from 'next/link';

import { SITE_PATHS } from '@/shared/config/site';
import { SiteIcon } from '@/shared/ui';

import { ReviewFile } from '../common/ReviewFile';

export const VerificationSection = () => (
  <section className='site-section site-width home-split is-reversed' data-tone='light'>
    <ReviewFile />
    <div>
      <h2>¿Cómo verifica Suminia a sus proveedores?</h2>
      <p className='site-section-lead'>Conoce qué revisamos antes de publicar un producto.</p>
      <Link className='site-link' href={SITE_PATHS.howItWorks}>
        Conoce el proceso <SiteIcon name='arrow' />
      </Link>
    </div>
  </section>
);

export default VerificationSection;
