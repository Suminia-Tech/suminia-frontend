'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { SITE_PATHS } from '@/shared/config/site';
import { useInView } from '@/shared/hooks/useInView';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { SiteIcon } from '@/shared/ui';

/* Como se comparan dos presentaciones del mismo producto. Es una demostracion:
   producto, precios y busqueda son ilustrativos, y la seccion lo dice.

   La primera vez que se ve, la busqueda se escribe, llegan las dos cajas y al
   final se señala la mas conveniente. Mover la barra la da por terminada: quien
   ya esta comparando no tiene que esperar a la animacion. */

const PRODUCT = 'Mascarilla quirúrgica';
const OPTIONS = [
  { units: 50, price: 14500 },
  { units: 100, price: 24000 },
];
const MIN = 50;
const MAX = 2000;
const STEP = 50;

const number = (value: number) => value.toLocaleString('es-CO');
const money = (value: number) => `$${number(Math.round(value))}`;

/* Los totales corren hasta el valor nuevo, en lugar de saltar. */
const useRunningValue = (target: number, still: boolean): number => {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    if (still || current.current === target) return;
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const run = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / 320));
      current.current = k === 1 ? target : from + (target - from) * (1 - (1 - k) ** 3);
      setValue(current.current);
      if (k < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [target, still]);

  return still ? target : value;
};

const Option = ({
  units,
  price,
  needed,
  best,
  still,
}: {
  units: number;
  price: number;
  needed: number;
  best: boolean;
  still: boolean;
}) => {
  const boxes = Math.ceil(needed / units);
  const total = useRunningValue(boxes * price, still);

  return (
    <li className={best ? 'is-best' : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada */}
      <img src='/assets/images/site/mask.webp' alt='' loading='lazy' />
      <h3>Caja x {units} unidades</h3>
      <dl>
        <div>
          <dt>Precio por caja</dt>
          <dd>{money(price)}</dd>
        </div>
        <div>
          <dt>Precio por unidad</dt>
          <dd>{money(price / units)}</dd>
        </div>
        <div>
          <dt>Cajas necesarias</dt>
          <dd>{number(boxes)}</dd>
        </div>
        <div>
          <dt>Unidades incluidas</dt>
          <dd>{number(boxes * units)}</dd>
        </div>
        <div className='comparison-total'>
          <dt>Total</dt>
          <dd>{money(total)}</dd>
        </div>
      </dl>
      <span className='comparison-stock'>
        <SiteIcon name='check' />
        Disponible
      </span>
      <em aria-hidden={!best}>Menor precio total</em>
    </li>
  );
};

/* Cuando aparece cada cosa, en milisegundos desde que termina de escribirse la
   busqueda: primera caja, segunda caja, la señal y la conclusion. */
const REVEALS = [550, 1150, 2500, 3300];

export const ComparisonSection = () => {
  const demo = useRef<HTMLDivElement>(null);
  const seen = useInView(demo, 0.45);
  const reduced = useReducedMotion();
  const [needed, setNeeded] = useState(500);
  const [typed, setTyped] = useState(0);
  const [stage, setStage] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const finished = reduced || skipped;
  const letters = finished ? PRODUCT.length : typed;
  const revealed = finished ? REVEALS.length : stage;

  useEffect(() => {
    if (!seen || finished || typed >= PRODUCT.length) return;
    const timer = setTimeout(() => setTyped(typed + 1), typed === 0 ? 500 : 85);
    return () => clearTimeout(timer);
  }, [seen, finished, typed]);

  const typingDone = typed >= PRODUCT.length;
  useEffect(() => {
    if (!typingDone || finished) return;
    const timers = REVEALS.map((wait, index) => setTimeout(() => setStage(index + 1), wait));
    return () => timers.forEach(clearTimeout);
  }, [typingDone, finished]);

  /* Gana la de menor total para esa cantidad, que no siempre es la mas grande. */
  const totals = OPTIONS.map(({ units, price }) => Math.ceil(needed / units) * price);
  const best = totals[1] < totals[0] ? 1 : 0;

  return (
    <section className='site-section site-width home-split' data-tone='light'>
      <div>
        <h2>Compara alternativas en un solo lugar</h2>
        <p className='site-section-lead'>
          Busca por referencia y compara presentaciones con ayuda de la inteligencia artificial.
        </p>
        <Link className='site-btn is-secondary' href={SITE_PATHS.catalog}>
          Buscar un producto <SiteIcon name='arrow' />
        </Link>
      </div>

      <div className={`comparison is-stage-${revealed}`} ref={demo}>
        <div className='comparison-search'>
          <SiteIcon name='search' />
          <span className='visually-hidden'>Búsqueda de ejemplo: {PRODUCT}</span>
          <span
            aria-hidden='true'
            className={seen && letters < PRODUCT.length ? 'is-typing' : undefined}
          >
            {PRODUCT.slice(0, letters)}
          </span>
        </div>

        <ul>
          {OPTIONS.map((option, index) => (
            <Option key={option.units} {...option} needed={needed} best={index === best} still={reduced} />
          ))}
        </ul>

        <p className='comparison-result'>
          <SiteIcon name='check' />
          <span aria-live='polite'>
            La caja x {OPTIONS[best].units} cuesta{' '}
            <strong>{money(Math.abs(totals[0] - totals[1]))} menos</strong>.
          </span>
        </p>

        <div className='comparison-slider'>
          <label htmlFor='comparison-units'>
            Unidades que necesitas
            <output htmlFor='comparison-units'>{number(needed)}</output>
          </label>
          <input
            id='comparison-units'
            type='range'
            min={MIN}
            max={MAX}
            step={STEP}
            value={needed}
            style={{ '--v': (needed - MIN) / (MAX - MIN) } as React.CSSProperties}
            onChange={(event) => {
              setSkipped(true);
              setNeeded(Number(event.target.value));
            }}
          />
        </div>
      </div>
      <p className='comparison-note'>
        Precios ilustrativos. Los precios del catálogo se muestran a las cuentas verificadas.
      </p>
    </section>
  );
};

export default ComparisonSection;
