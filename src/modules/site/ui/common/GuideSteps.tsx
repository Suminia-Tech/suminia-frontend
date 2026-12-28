'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useInView } from '@/shared/hooks/useInView';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { SiteIcon } from '@/shared/ui';

import type { Guide } from '../../lib/content';

/* Los cuatro pasos de una guia. La linea avanza y cada paso se enciende cuando
   ella llega; todo el recorrido dura unos seis segundos y ocurre una vez, cuando
   los pasos estan a la vista. */

const FIRST_STEP_MS = 350;
const LINE_START_MS = 1250;
const STEP_START_MS = 2350;
const STEP_EVERY_MS = 1650;

export const GuideSteps = ({ steps }: { steps: Guide['steps'] }) => {
  const list = useRef<HTMLOListElement>(null);
  const seen = useInView(list, 0.4);
  const reduced = useReducedMotion();
  const last = steps.length - 1;
  const [progress, setProgress] = useState({ line: 0, reached: -1 });
  const line = reduced ? last : progress.line;
  const reached = reduced ? last : progress.reached;

  useEffect(() => {
    if (!seen || reduced) return;
    const timers = [
      setTimeout(() => setProgress((now) => ({ ...now, reached: 0 })), FIRST_STEP_MS),
    ];
    for (let step = 1; step <= last; step++) {
      const wait = (step - 1) * STEP_EVERY_MS;
      timers.push(
        setTimeout(() => setProgress((now) => ({ ...now, line: step })), LINE_START_MS + wait),
        setTimeout(() => setProgress((now) => ({ ...now, reached: step })), STEP_START_MS + wait),
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [seen, reduced, last]);

  /* En celular los pasos van en columna y no miden lo mismo: el largo de la
     linea sale de donde quedo cada uno. */
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const measure = () => {
      const items = [...element.children] as HTMLElement[];
      const full = items[last]?.offsetTop ?? 0;
      element.style.setProperty('--h', `${full}px`);
      const share = window.innerWidth < 861 && full ? items[line].offsetTop / full : line / last;
      element.style.setProperty('--p', String(share));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [line, last]);

  return (
    <ol className='guide-steps' ref={list}>
      {steps.map((step, index) => (
        <li key={step.title} className={index <= reached ? 'is-reached' : undefined} data-guide-step>
          <span className='site-chip' data-chip>
            <SiteIcon name={step.icon} />
          </span>
          <h3>
            {index + 1}. {step.title}
          </h3>
          <p>{step.text}</p>
        </li>
      ))}
    </ol>
  );
};

export default GuideSteps;
