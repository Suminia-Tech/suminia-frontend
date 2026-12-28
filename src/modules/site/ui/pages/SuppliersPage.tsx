'use client';

import Link from 'next/link';
import { useRef } from 'react';

import { SITE_PATHS } from '@/shared/config/site';
import { SectionHead, SiteIcon } from '@/shared/ui';

import { useSiteTone } from '../../hooks/useSiteTone';
import { GUIDES } from '../../lib/content';
import { GuideSteps } from '../common/GuideSteps';
import { ReviewFile } from '../common/ReviewFile';
import { CoverageMap } from './CoverageMap';

export const SuppliersPage = () => {
  const root = useRef<HTMLDivElement>(null);
  const guide = GUIDES.supplier;
  useSiteTone(root);

  return (
    <div className='site-ui site-page' ref={root}>
      <div className='site-width' data-tone='light'>
        <section className='site-intro'>
          <div>
            <h1>{guide.title}</h1>
            <p className='site-section-lead'>
              Cuatro pasos para ofrecer tus productos a instituciones y profesionales de la salud.
            </p>
            <div className='site-actions'>
              <Link className='site-btn' href={guide.href} scroll={false}>
                {guide.action} <SiteIcon name='arrow' />
              </Link>
              <Link className='site-btn is-secondary' href={SITE_PATHS.howItWorks}>
                Conoce el proceso
              </Link>
            </div>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada */}
            <img src='/assets/images/site/supplier.webp' alt='Proveedor revisa su inventario en una tableta' />
          </figure>
        </section>

        <section className='site-block guide-card'>
          <SectionHead title='Del registro al despacho' />
          <GuideSteps steps={guide.steps} />
        </section>
      </div>

      <CoverageMap />

      <section className='site-width site-block home-split is-reversed' data-tone='light'>
        <ReviewFile />
        <div>
          <h2>Qué revisamos antes de publicar</h2>
          <p className='site-section-lead'>
            Cada producto pasa por tres comprobaciones antes de aparecer en el catálogo.
          </p>
          <Link className='site-link' href={SITE_PATHS.howItWorks}>
            Cómo funciona Suminia <SiteIcon name='arrow' />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default SuppliersPage;
