'use client';

import { useEffect, useRef, useState } from 'react';

import { useInView } from '@/shared/hooks/useInView';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import type { SiteIconName } from '@/shared/lib/siteIcons';
import { SiteIcon } from '@/shared/ui';

const STAGES: { icon: SiteIconName; title: string; text: string }[] = [
  {
    icon: 'manufacturer',
    title: 'El proveedor publica',
    text: 'Registra su empresa, adjunta los documentos y carga su portafolio.',
  },
  {
    icon: 'shield',
    title: 'Suminia revisa',
    text: 'Comprueba los documentos del proveedor y los soportes de cada producto.',
  },
  {
    icon: 'hospital',
    title: 'El comprador recibe',
    text: 'El proveedor prepara el pedido y lo despacha directamente al comprador.',
  },
];

/* Las tres etapas, de la publicacion a la entrega: la linea las une y cada una
   se enciende cuando ella llega. */
export const ProcessFlow = () => {
  const list = useRef<HTMLOListElement>(null);
  const seen = useInView(list, 0.5);
  const reduced = useReducedMotion();
  const [reached, setReached] = useState(-1);
  const current = reduced ? STAGES.length : reached;

  useEffect(() => {
    if (!seen || reduced) return;
    const timers = STAGES.map((_, index) =>
      setTimeout(() => setReached(index), 300 + index * 1250),
    );
    return () => timers.forEach(clearTimeout);
  }, [seen, reduced]);

  return (
    <ol className={`process-flow${seen || reduced ? ' is-running' : ''}`} ref={list}>
      {STAGES.map((stage, index) => (
        <li key={stage.title} className={index <= current ? 'is-reached' : undefined}>
          <span className='site-chip'>
            <SiteIcon name={stage.icon} />
          </span>
          <h2>{stage.title}</h2>
          <p>{stage.text}</p>
        </li>
      ))}
    </ol>
  );
};

export default ProcessFlow;
