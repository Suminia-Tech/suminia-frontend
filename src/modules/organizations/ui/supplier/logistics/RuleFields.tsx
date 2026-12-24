'use client';

import { formatPesos } from '@/shared/lib/shippingTerms';
import { MoneyInput } from '@/shared/ui';

import {
  DAYS_OPTIONS,
  RATE_OPTIONS,
  type DaysKind,
  type DaysValues,
  type RateValues,
} from '../../../lib/logistics';
import type { ZoneShipping } from '../../../model/logistics.types';

const monto = (s: string) => (s.trim() && Number(s) > 0 ? formatPesos(Number(s)) : null);

/* La condicion en una linea, como la leera quien revisa la tarifa. Nula
   mientras falte un monto. */
const condicion = (r: RateValues): { main: string; detail?: string } | null => {
  switch (r.shipping) {
    case 'FREE':
      return { main: 'Envío gratuito' };
    case 'PAID':
      return monto(r.shippingCost) ? { main: `${monto(r.shippingCost)} por envío` } : null;
    case 'FREE_FROM_AMOUNT':
      return monto(r.freeShippingFrom) && monto(r.shippingCost)
        ? {
            main: `Gratuito desde ${monto(r.freeShippingFrom)}`,
            detail: `Para órdenes inferiores: ${monto(r.shippingCost)}`,
          }
        : null;
    default:
      return null;
  }
};

/* La modalidad de una tarifa y sus montos. Solo se piden los montos que la
   modalidad usa, y debajo se resume la condicion que queda. */
export const RateFields = ({
  id,
  value,
  onChange,
}: {
  id: string;
  value: RateValues;
  onChange: (value: RateValues) => void;
}) => {
  const resumen = condicion(value);
  return (
    <>
      <div className='form-grid-full'>
        <span className='form-label d-block'>Modalidad de envío</span>
        <div className='option-list' role='radiogroup' aria-label='Modalidad de envío'>
          {RATE_OPTIONS.map((option) => (
            <div className='form-check' key={option.value}>
              <input
                id={`${id}-modo-${option.value}`}
                type='radio'
                name={`${id}-modo`}
                className='form-check-input'
                checked={value.shipping === option.value}
                onChange={() => onChange({ ...value, shipping: option.value })}
              />
              <label className='form-check-label' htmlFor={`${id}-modo-${option.value}`}>
                {option.label}
              </label>
            </div>
          ))}
        </div>
      </div>
      {value.shipping === 'FREE_FROM_AMOUNT' && (
        <div>
          <label className='form-label' htmlFor={`${id}-desde`}>
            Envío gratuito desde (COP)
          </label>
          <MoneyInput
            id={`${id}-desde`}
            placeholder='1400000'
            value={value.freeShippingFrom}
            onChange={(freeShippingFrom) => onChange({ ...value, freeShippingFrom })}
          />
        </div>
      )}
      {(value.shipping === 'PAID' || value.shipping === 'FREE_FROM_AMOUNT') && (
        <div>
          <label className='form-label' htmlFor={`${id}-tarifa`}>
            {value.shipping === 'FREE_FROM_AMOUNT'
              ? 'Tarifa para montos inferiores (COP)'
              : 'Tarifa fija de envío (COP)'}
          </label>
          <MoneyInput
            id={`${id}-tarifa`}
            placeholder='30000'
            value={value.shippingCost}
            onChange={(shippingCost) => onChange({ ...value, shippingCost })}
          />
        </div>
      )}
      {value.shipping === 'FREE_FROM_AMOUNT' && (
        <small className='font-light form-grid-full rate-fields-help'>
          Se calcula sobre el subtotal de los productos de la orden de compra al proveedor, sin
          IVA ni envío. Es independiente del pedido mínimo de tus condiciones comerciales.
        </small>
      )}
      {resumen && (
        <div className='rate-condition form-grid-full'>
          <small className='font-light d-block'>Condición aplicable</small>
          <strong>{resumen.main}</strong>
          {resumen.detail && <small className='d-block'>{resumen.detail}</small>}
        </div>
      )}
    </>
  );
};

/* El plazo: el mismo dia (sujeto al horario), el dia habil siguiente o un
   intervalo de dias habiles. Iguales se aceptan: "3 a 3" es tres dias. */
export const DaysFields = ({
  id,
  value,
  onChange,
}: {
  id: string;
  value: DaysValues;
  onChange: (value: DaysValues) => void;
}) => (
  <>
    <div>
      <label className='form-label' htmlFor={`${id}-modo`}>
        Tiempo estimado
      </label>
      <select
        id={`${id}-modo`}
        className='form-control'
        value={value.kind}
        onChange={(event) => onChange({ ...value, kind: event.target.value as DaysKind | '' })}
      >
        {value.kind === '' && (
          <option value='' disabled>
            Elige una opción
          </option>
        )}
        {DAYS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
    {value.kind === 'SAME_DAY' && (
      <small className='font-light form-grid-full'>
        Activa los destinos y la hora límite en Días y horarios de operación. Fuera del
        horario aplica el día hábil siguiente.
      </small>
    )}
    {value.kind === 'RANGE' && (
      <div className='logistics-days-range'>
        <div>
          <label className='form-label' htmlFor={`${id}-desde`}>
            Desde (días hábiles)
          </label>
          <input
            id={`${id}-desde`}
            className='form-control'
            type='number'
            inputMode='numeric'
            min={1}
            max={90}
            step={1}
            value={value.daysMin}
            onChange={(event) => onChange({ ...value, daysMin: event.target.value })}
          />
        </div>
        <div>
          <label className='form-label' htmlFor={`${id}-hasta`}>
            Hasta (días hábiles)
          </label>
          <input
            id={`${id}-hasta`}
            className='form-control'
            type='number'
            inputMode='numeric'
            min={1}
            max={90}
            step={1}
            value={value.daysMax}
            onChange={(event) => onChange({ ...value, daysMax: event.target.value })}
          />
        </div>
      </div>
    )}
  </>
);
