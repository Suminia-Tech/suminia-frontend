'use client';

import {
  DELIVERY_KIND_OPTIONS,
  emptyDelivery,
  toDeliveryDays,
  toDeliveryValues,
  type DeliveryKind,
  type DeliveryValues,
} from '../../lib/deliveryTime';

interface DeliveryTimeInputProps {
  id: string;
  value: DeliveryValues;
  onChange: (value: DeliveryValues) => void;
}

/* La forma del tiempo y, segun ella, uno o dos numeros. */
export const DeliveryTimeInput = ({
  id,
  value,
  onChange,
}: DeliveryTimeInputProps) => {
  const set = (patch: Partial<DeliveryValues>) => onChange({ ...value, ...patch });

  return (
    <div className='delivery-days'>
      <select
        id={id}
        className='form-control delivery-kind'
        aria-label='Forma del tiempo de entrega'
        value={value.kind}
        onChange={(event) => set({ kind: event.target.value as DeliveryKind | '' })}
      >
        {/* Solo mientras no ha elegido, y sin poder volver a ella: no es una
            respuesta, es el hueco antes de darla. */}
        {value.kind === '' && (
          <option value='' disabled>
            Elige una opción
          </option>
        )}
        {DELIVERY_KIND_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {(value.kind === 'fixed' || value.kind === 'range') && (
        <input
          type='number'
          min={value.kind === 'fixed' ? 1 : 0}
          max={90}
          className='form-control'
          aria-label={value.kind === 'fixed' ? 'Días hábiles' : 'Días hábiles, desde'}
          placeholder={value.kind === 'fixed' ? '3' : '2'}
          value={value.min}
          onChange={(event) => set({ min: event.target.value })}
        />
      )}
      {value.kind === 'range' && (
        <>
          <span className='font-light'>a</span>
          <input
            type='number'
            min={1}
            max={90}
            className='form-control'
            aria-label='Días hábiles, hasta'
            placeholder='5'
            value={value.max}
            onChange={(event) => set({ max: event.target.value })}
          />
        </>
      )}
      {(value.kind === 'fixed' || value.kind === 'range') && (
        <span className='font-light'>días hábiles</span>
      )}
    </div>
  );
};
