'use client';

import { useEffect, useRef, useState } from 'react';

import { useInView } from '@/shared/hooks/useInView';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { SiteIcon } from '@/shared/ui';

import { REVIEW_STEPS } from '../../lib/content';

/* Un expediente de ejemplo que se va aprobando. Explica la revision mejor que
   una lista: se ve que cada comprobacion se hace y queda cerrada. */
export const ReviewFile = () => {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, 0.55);
  const reduced = useReducedMotion();
  const [checked, setChecked] = useState(0);
  const approved = reduced ? REVIEW_STEPS.length : checked;

  useEffect(() => {
    if (!seen || reduced) return;
    const timers = REVIEW_STEPS.map((_, index) =>
      setTimeout(() => setChecked(index + 1), 650 + index * 750),
    );
    return () => timers.forEach(clearTimeout);
  }, [seen, reduced]);

  return (
    <div className='review-file' ref={box}>
      <div className='review-file-head'>
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada */}
          <img src='/assets/images/site/edta-tubes.webp' alt='' width={58} height={48} loading='lazy' />
        </span>
        <div>
          <h3>Tubos de extracción de sangre EDTA</h3>
          <small>Ejemplo de revisión</small>
        </div>
      </div>
      <ul>
        {REVIEW_STEPS.map((step, index) => (
          <li key={step.title} className={index < approved ? 'is-approved' : undefined}>
            <SiteIcon name={step.icon} />
            <div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
            <span className='review-file-state'>{index < approved ? 'Aprobado' : 'En revisión'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ReviewFile;
