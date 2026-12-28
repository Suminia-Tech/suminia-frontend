'use client';

import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';

import type { SiteIconName } from '../lib/siteIcons';
import { SiteIcon } from './SiteIcon';

/* Una fila de paneles donde se abre uno a la vez y los demas se recogen. La
   usan "Explora por categoría" y el Ecosistema, en modulos distintos.

   El raton los abre al detenerse encima, con un instante de espera para que
   cruzar la fila no los vaya abriendo todos; el teclado y el dedo, al pulsar. */

export interface ExpandingPanel {
  id: string;
  icon: SiteIconName;
  label: string;
  style?: CSSProperties;
  /** La foto o el dibujo del fondo, a la derecha del panel. */
  art?: ReactNode;
  content: ReactNode;
}

interface ExpandingPanelsProps {
  panels: ExpandingPanel[];
  open: string | null;
  onOpen: (id: string) => void;
  className?: string;
  /** Con que atributo encuentra el recorrido de la portada cada panel. */
  marker: 'category' | 'ecosystem';
  journey?: string;
}

const HOVER_DELAY = 110;

export const ExpandingPanels = ({
  panels,
  open,
  onOpen,
  className,
  marker,
  journey,
}: ExpandingPanelsProps) => {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => cancel, []);

  const enter = (event: PointerEvent, id: string) => {
    if (event.pointerType !== 'mouse' || window.innerWidth <= 860) return;
    cancel();
    timer.current = setTimeout(() => onOpen(id), HOVER_DELAY);
  };

  return (
    <div className={`site-panels${className ? ` ${className}` : ''}`} data-journey={journey}>
      {panels.map((panel) => {
        const isOpen = panel.id === open;
        return (
          <article
            key={panel.id}
            className={`site-panel${isOpen ? ' is-open' : ''}`}
            style={panel.style}
            data-category-panel={marker === 'category' ? panel.id : undefined}
            data-ecosystem-panel={marker === 'ecosystem' ? panel.id : undefined}
            onPointerEnter={(event) => enter(event, panel.id)}
            onPointerLeave={cancel}
          >
            <button
              type='button'
              className='site-panel-toggle'
              aria-expanded={isOpen}
              onClick={() => onOpen(panel.id)}
            >
              <span className='site-chip' data-chip>
                <SiteIcon name={panel.icon} />
              </span>
              <span className='site-panel-name'>{panel.label}</span>
            </button>
            {panel.art}
            <div className='site-panel-content' inert={!isOpen}>
              {panel.content}
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default ExpandingPanels;
