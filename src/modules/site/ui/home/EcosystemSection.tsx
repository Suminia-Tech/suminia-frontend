'use client';

import { useState } from 'react';

import { categoryStyle } from '@/shared/config/categoryTheme';
import { ExpandingPanels, SectionHead, SiteIcon } from '@/shared/ui';

import { ECOSYSTEM, ECOSYSTEM_LEAD } from '../../lib/content';
import type { InitiativeId } from '../../model/site.types';
import { InterestDialog } from '../common/InterestDialog';

export const EcosystemSection = ({
  open,
  onOpen,
}: {
  open: string | null;
  onOpen: (id: string) => void;
}) => {
  const [interest, setInterest] = useState<InitiativeId | null>(null);

  return (
    <section className='site-section site-width home-ecosystem' data-tone='dark'>
      <SectionHead title='Ecosistema Suminia' lead={ECOSYSTEM_LEAD} />
      <ExpandingPanels
        className='is-ecosystem'
        marker='ecosystem'
        open={open}
        onOpen={onOpen}
        panels={ECOSYSTEM.map((item) => ({
          id: item.id,
          icon: item.icon,
          label: item.name,
          style: categoryStyle({ color: item.color, tint: '#0c2949' }),
          art: <SiteIcon name={item.icon} className='site-panel-art' />,
          content: (
            <>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <button
                type='button'
                className='site-btn'
                aria-label={`Me interesa ${item.name}`}
                onClick={() => setInterest(item.id)}
              >
                Me interesa
              </button>
            </>
          ),
        }))}
      />
      <InterestDialog initiativeId={interest} onClose={() => setInterest(null)} />
    </section>
  );
};

export default EcosystemSection;
