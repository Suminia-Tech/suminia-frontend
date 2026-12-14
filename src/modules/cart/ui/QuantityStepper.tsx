'use client';

import { useState } from 'react';
import { Minus, Plus } from 'react-feather';

import {
  fitQuantity,
  initialQuantity,
  stepDown,
  stepUp,
  type PurchaseRules,
} from '../lib/quantity';

/* El selector de cantidad de un formato.

   Los botones se mueven de multiplo en multiplo y no de uno en uno: si el
   proveedor despacha de 5 en 5, las cantidades intermedias no existen y
   ofrecerlas solo lleva a un error. El campo se deja escribir a mano —pedir 240
   a base de pulsaciones seria absurdo—.

   Lo escrito se queda en borrador hasta salir del campo o pulsar Enter. Si cada
   tecla se enviara, borrar la cantidad para escribir otra mandaba un 0 al
   servidor y salia un error en rojo por algo que el comprador ni habia
   terminado de hacer. Al confirmar, un campo vacio vuelve a la cantidad que
   habia y un numero imposible se lleva al pedido valido mas cercano. */

interface QuantityStepperProps {
  value: number;
  rules: PurchaseRules;
  disabled?: boolean;
  onChange: (quantity: number) => void;
  /** Para que el lector de pantalla sepa de que formato es este selector. */
  label: string;
}

export const QuantityStepper = ({
  value,
  rules,
  disabled,
  onChange,
  label,
}: QuantityStepperProps) => {
  const minimo = initialQuantity(rules);
  // null mientras no se esta escribiendo: entonces se muestra `value` tal cual.
  const [borrador, setBorrador] = useState<string | null>(null);

  const confirma = () => {
    if (borrador === null) return;
    setBorrador(null);
    if (borrador.trim() === '') return;
    const cantidad = fitQuantity(Number(borrador), rules);
    if (cantidad !== value) onChange(cantidad);
  };

  return (
    <div className='cart-stepper'>
      <button
        type='button'
        aria-label={`Quitar ${rules.orderMultiple} de ${label}`}
        disabled={disabled || value <= minimo}
        onClick={() => onChange(stepDown(value, rules))}
      >
        <Minus size={14} />
      </button>
      <input
        type='number'
        className='form-control'
        aria-label={`Cantidad de ${label}`}
        value={borrador ?? value}
        min={minimo}
        step={rules.orderMultiple}
        disabled={disabled}
        onChange={(event) => setBorrador(event.target.value)}
        onBlur={confirma}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') setBorrador(null);
        }}
      />
      <button
        type='button'
        aria-label={`Añadir ${rules.orderMultiple} de ${label}`}
        disabled={disabled || value + rules.orderMultiple > rules.stock}
        onClick={() => onChange(stepUp(value, rules))}
      >
        <Plus size={14} />
      </button>
    </div>
  );
};

export default QuantityStepper;
