'use client';

import { MoneyInput } from '@/shared/ui';

import {
  DAYS_OPTIONS,
  RATE_OPTIONS,
  type DaysKind,
  type DaysValues,
  type RateValues,
} from '../../../lib/logistics';
import type { ZoneShipping } from '../../../model/logistics.types';

/* La modalidad de una tarifa y sus montos. Solo se piden los montos que la
   modalidad usa: "Siempre gratuito" no tiene ninguno. */
export const RateFields = ({
  id,
  value,
  onChange,
}: {
  id: string;
  value: RateValues;
  onChange: (value: RateValues) => void;
}) => (
  <>
    <div>
      <label className='form-label' htmlFor={`${id}-modo`}>
        Modalidad de envío
      </label>
      <select
        id={`${id}-modo`}
        className='form-control'
        value={value.shipping}
        onChange={(event) =>
          onChange({ ...value, shipping: event.target.value as ZoneShipping | '' })
        }
      >
        {value.shipping === '' && (
          <option value='' disabled>
            Elige una modalidad
          </option>
        )}
        {RATE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
    {value.shipping === 'FREE_FROM_AMOUNT' && (
      <div>
        <label className='form-label' htmlFor={`${id}-desde`}>
          Envío gratuito desde (COP, sin IVA)
        </label>
        <MoneyInput
          id={`${id}-desde`}
          placeholder='1400000'
          value={value.freeShippingFrom}
          onChange={(freeShippingFrom) => onChange({ ...value, freeShippingFrom })}
        />
        <small className='font-light'>
          Subtotal de la orden de compra a tus precios, antes de IVA y sin el envío. Es
          independiente del pedido mínimo de tus condiciones comerciales.
        </small>
      </div>
    )}
    {(value.shipping === 'PAID' || value.shipping === 'FREE_FROM_AMOUNT') && (
      <div>
        <label className='form-label' htmlFor={`${id}-tarifa`}>
          {value.shipping === 'FREE_FROM_AMOUNT'
            ? 'Tarifa fija si no alcanza el monto mínimo (COP)'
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
  </>
);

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
        Activa los destinos y la hora límite en Horarios y días de distribución. Fuera del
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
