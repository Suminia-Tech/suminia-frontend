'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { SITE_PATHS } from '@/shared/config/site';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';

import { createCoverageMap } from '../../lib/coverageMap';

const MESSAGES = [
  {
    title: '¿Hasta dónde llegan hoy tus productos?',
    text: 'Un portafolio publicado puede encontrarse desde cualquier ciudad del país.',
  },
  {
    title: 'El abastecimiento en salud está cambiando.',
    text: 'Instituciones y profesionales buscan, comparan y compran en línea.',
  },
  {
    title: 'Haz que más compradores encuentren tus productos',
    text: 'Presenta tu portafolio a instituciones y profesionales de la salud.',
    action: true,
  },
];

/* El mapa ocupa la pantalla mientras se baja y los mensajes se relevan. */
export const CoverageMap = () => {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!section.current || !canvas.current) return;
    return createCoverageMap(section.current, canvas.current, reduced, setStage);
  }, [reduced]);

  return (
    <section className='coverage-map' data-tone='dark' ref={section}>
      <div className='coverage-map-view'>
        <canvas
          ref={canvas}
          role='img'
          aria-label='Mapa de Colombia en relieve con rutas ilustrativas entre Medellín, Barranquilla, Bucaramanga, Bogotá, Cali y Pasto'
        />
        <div className='site-width'>
          {MESSAGES.map((message, index) => (
            <div
              key={message.title}
              className={`scene-message${index === stage ? ' is-active' : ''}`}
              inert={index !== stage}
            >
              <h2>{message.title}</h2>
              <p>{message.text}</p>
              {message.action && (
                <div className='site-actions'>
                  <Link className='site-btn is-light' href={SITE_PATHS.registerSupplier} scroll={false}>
                    Quiero ser proveedor
                  </Link>
                </div>
              )}
            </div>
          ))}
          <p className='coverage-map-note'>
            Rutas ilustrativas. No representan clientes, entregas ni cobertura vigente.
          </p>
        </div>
      </div>
    </section>
  );
};

export default CoverageMap;
