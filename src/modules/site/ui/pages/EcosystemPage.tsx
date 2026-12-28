'use client';

import { useEffect, useRef, useState } from 'react';

import { categoryStyle } from '@/shared/config/categoryTheme';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { SiteIcon } from '@/shared/ui';

import { useSiteTone } from '../../hooks/useSiteTone';
import { ECOSYSTEM, ECOSYSTEM_LEAD } from '../../lib/content';
import { createEcosystemSpheres, type EcosystemSpheres } from '../../lib/ecosystemSpheres';
import type { InitiativeId } from '../../model/site.types';
import { InterestDialog } from '../common/InterestDialog';

export const EcosystemPage = () => {
  const root = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spheres = useRef<EcosystemSpheres | null>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(-1);
  const [interest, setInterest] = useState<InitiativeId | null>(null);
  useSiteTone(root);

  useEffect(() => {
    if (!section.current || !canvas.current) return;
    const scene = createEcosystemSpheres(section.current, canvas.current, reduced, setActive);
    spheres.current = scene;
    return () => {
      scene.destroy();
      spheres.current = null;
    };
  }, [reduced]);

  return (
    <div className='site-ui' ref={root}>
      <section className='ecosystem-scene' data-tone='dark' ref={section}>
        <div className='ecosystem-scene-view'>
          <canvas
            ref={canvas}
            role='img'
            aria-label='Suminia en el centro y cuatro iniciativas a su alrededor: Circular, Educación, Tech e Insights'
          />
          <div className='site-width'>
            <div className={`scene-message${active < 0 ? ' is-active' : ''}`} inert={active >= 0}>
              <h1>Ecosistema Suminia</h1>
              <p>{ECOSYSTEM_LEAD}</p>
            </div>
            {ECOSYSTEM.map((item, index) => (
              <div
                key={item.id}
                className={`scene-message${index === active ? ' is-active' : ''}`}
                inert={index !== active}
                style={categoryStyle({ color: item.color, tint: item.color })}
              >
                <h2>{item.name}</h2>
                <p>{item.description}</p>
                <button
                  type='button'
                  className='site-btn is-tinted'
                  aria-label={`Me interesa ${item.name}`}
                  onClick={() => setInterest(item.id)}
                >
                  Me interesa
                </button>
              </div>
            ))}
            <div className='site-filters' role='group' aria-label='Iniciativas'>
              {ECOSYSTEM.map((item, index) => (
                <button
                  key={item.id}
                  type='button'
                  aria-pressed={index === active}
                  style={categoryStyle({ color: item.color, tint: item.color })}
                  onClick={() => spheres.current?.goTo(index)}
                >
                  <SiteIcon name={item.icon} />
                  {item.shortName}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
      <InterestDialog initiativeId={interest} onClose={() => setInterest(null)} />
    </div>
  );
};

export default EcosystemPage;
