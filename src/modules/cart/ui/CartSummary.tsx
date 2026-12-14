'use client';

import { AlertCircle } from 'react-feather';

import { useGetCartQuery } from '../api/cartApi';
import { useCanBuy } from '../hooks/useCanBuy';
import { SkeletonRows } from '@/shared/ui';

/* Lo que se va a pedir, de solo lectura.

   Es el carrito sin botones: quien llega a confirmar ya decidio, y dejarle
   cambiar cantidades aqui solo invita a dar vueltas. Para eso esta el carrito,
   a un clic. */

const pesos = (valor: number, moneda: string) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(valor);

/* En el checkout los totales los da el resumen del pedido, con el envio: ahi
   se piden sin ellos, para no leer dos totales. */
export const CartSummary = ({ withTotals = true }: { withTotals?: boolean } = {}) => {
  const { canBuy, hydrated } = useCanBuy();
  const { data, isLoading } = useGetCartQuery(undefined, {
    skip: !hydrated || !canBuy,
  });

  if (!hydrated || isLoading) return <SkeletonRows rows={3} />;

  const cart = data?.data;
  if (!cart || cart.itemCount === 0) {
    return <p className='font-light'>Tu carrito está vacío.</p>;
  }

  return (
    <div className='checkout-summary'>
      {cart.groups.map((group) => (
        <div className='checkout-group' key={group.key}>
          <div className='checkout-group-head'>
            <h4>{group.label}</h4>
            <strong>{pesos(group.subtotal, cart.currency)}</strong>
          </div>

          <ul className='checkout-lines'>
            {group.items.map((item) => (
              <li key={item.id}>
                <span>
                  {item.quantity} × {item.productName}
                  <small className='font-light'>
                    {' '}
                    · {item.presentationName}
                  </small>
                </span>
                <span>{pesos(item.subtotal, cart.currency)}</span>
              </li>
            ))}
          </ul>

          {!group.meetsMinimum && group.minOrderValue !== null && (
            <p className='cart-group-min'>
              <AlertCircle size={15} />
              Este envío sale desde{' '}
              {pesos(group.minOrderValue, cart.currency)}. Te faltan{' '}
              <strong>
                {pesos(group.minOrderValue - group.subtotal, cart.currency)}
              </strong>
              .
            </p>
          )}
        </div>
      ))}

      {withTotals && (
        <ul className='cart-summary-lines'>
          <li>
            <span className='font-light'>Subtotal</span>
            <span>{pesos(cart.subtotal, cart.currency)}</span>
          </li>
          <li>
            <span className='font-light'>IVA</span>
            <span>{pesos(cart.tax, cart.currency)}</span>
          </li>
          <li className='cart-summary-total'>
            <span>Total</span>
            <strong>{pesos(cart.total, cart.currency)}</strong>
          </li>
        </ul>
      )}
    </div>
  );
};

export default CartSummary;
