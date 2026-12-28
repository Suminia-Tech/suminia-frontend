'use client';

import Link from 'next/link';
import { useState } from 'react';

import { SectionHead, SiteIcon } from '@/shared/ui';

import { GUIDES, type GuideAudience } from '../../lib/content';
import { GuideSteps } from '../common/GuideSteps';

const AUDIENCES: GuideAudience[] = ['buyer', 'supplier'];

export const GuidesSection = () => {
  const [audience, setAudience] = useState<GuideAudience>('buyer');
  const guide = GUIDES[audience];

  return (
    <section className='site-section site-width' data-tone='light'>
      <div className='guide-card' data-journey='guide'>
        <SectionHead title={guide.title}>
          <div className='site-segmented' role='group' aria-label='Guía para'>
            {AUDIENCES.map((key) => (
              <button
                key={key}
                type='button'
                aria-pressed={key === audience}
                onClick={() => setAudience(key)}
              >
                {GUIDES[key].tab}
              </button>
            ))}
          </div>
        </SectionHead>
        <div aria-live='polite'>
          {/* La key vuelve a empezar el recorrido al cambiar de guia. */}
          <GuideSteps key={audience} steps={guide.steps} />
          <Link className='site-btn' href={guide.href} scroll={false}>
            {guide.action} <SiteIcon name='arrow' />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default GuidesSection;
