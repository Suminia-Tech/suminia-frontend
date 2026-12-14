'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ComponentType } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { LoadingOverlay } from '@/shared/ui';

import { usePlaceOrdersMutation } from '../api/ordersApi';
import type { PaymentMethod } from '../model/order.types';
import PaymentMethodPicker from './common/PaymentMethodPicker';
import OrderSummary from './common/OrderSummary';

/* Confirmar el pedido.

   Lo que se confirma y a donde va lo ponen otros modulos —el carrito y las
   sedes— y entran como componentes desde la pagina: un modulo nunca importa
   otro, y la pagina si los ve a los dos.

   El cuerpo que se manda es minimo: la sede y una nota. Lo que se pide sale del
   carrito, que el servidor lee por su cuenta. Mandarle las lineas desde aqui
   seria dejarle al navegador decir que precio pago. */

interface CheckoutScreenProps {
  Summary: ComponentType<{ withTotals?: boolean }>;
  LocationPicker: ComponentType<{
    value: string;
    onChange: (locationId: string) => void;
  }>;
}

export const CheckoutScreen = ({
  Summary,
  LocationPicker,
}: CheckoutScreenProps) => {
  const router = useRouter();
  const [placeOrders, { isLoading }] = usePlaceOrdersMutation();
  const [locationId, setLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [buyerReference, setBuyerReference] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TRANSFER');
  const [error, setError] = useState<string | null>(null);

  const confirmar = async () => {
    setError(null);

    try {
      const respuesta = await placeOrders({
        ...(locationId ? { deliveryLocationId: locationId } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(buyerReference.trim() ? { buyerReference: buyerReference.trim() } : {}),
        paymentMethod,
      }).unwrap();

      const pedidos = respuesta.data;
      toast.success(
        pedidos.length === 1
          ? `Pedido ${pedidos[0].code} confirmado`
          : pedidos[0].group
            ? `Compra ${pedidos[0].group.code} confirmada con ${pedidos.length} envíos`
            : `${pedidos.length} pedidos confirmados, uno por cada envío`,
      );

      /* A la ficha si es uno solo, y al listado si son varios: con uno hay algo
         concreto que mirar, con varios lo util es verlos juntos. */
      router.push(
        pedidos.length === 1
          ? `/buyer/orders/${pedidos[0].id}`
          : '/buyer/orders',
      );
    } catch (err) {
      /* En el recuadro y no solo en un aviso flotante: aqui el motivo importa
         —un minimo sin alcanzar, algo que se agoto— y hay que poder releerlo. */
      setError(extractErrorMessage(err, 'No se pudo confirmar el pedido.'));
    }
  };

  return (
    <>
      <LoadingOverlay isOpen={isLoading} />

      <div className='checkout-layout'>
        <div>
          <div className='box-head'>
            <h3>¿A dónde lo llevamos?</h3>
          </div>
          <LocationPicker value={locationId} onChange={setLocationId} />

          {/* Las indicaciones van con la direccion: son de esta entrega. */}
          <label className='form-label mt-3' htmlFor='indicaciones-entrega'>
            Indicaciones para la entrega <span className='font-light'>(opcional)</span>
          </label>
          <textarea
            id='indicaciones-entrega'
            className='form-control'
            rows={2}
            maxLength={1000}
            placeholder='Piso, consultorio o área que recibe, horario de recepción...'
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />

          {/* El numero con que la clinica registra la compra en su sistema:
              queda en la compra y se puede buscar en Mis pedidos. */}
          <label className='form-label mt-3' htmlFor='orden-compra-interna'>
            Orden de compra interna <span className='font-light'>(opcional)</span>
          </label>
          <input
            id='orden-compra-interna'
            type='text'
            className='form-control'
            maxLength={60}
            placeholder='Número de la orden de compra en tu sistema'
            value={buyerReference}
            onChange={(event) => setBuyerReference(event.target.value)}
          />

          <div className='box-head mt-4'>
            <h3>¿Cómo pagas?</h3>
          </div>
          {/* Sin el total: el carrito es de otro modulo. Si no cabe en el cupo,
              el backend lo dice al confirmar, en el recuadro de abajo. */}
          <PaymentMethodPicker value={paymentMethod} onChange={setPaymentMethod} total={null} />

        </div>

        <aside className='checkout-side'>
          <div className='box-head'>
            <h3>Tu pedido</h3>
          </div>

          {/* Las lineas, sin totales: los da el resumen de abajo, con el
              envio, que depende de la sede y se calcula con la elegida. */}
          <Summary withTotals={false} />
          {locationId && (
            <>
              <div className='box-head mt-3'>
                <h3>Resumen del pedido</h3>
              </div>
              <OrderSummary locationId={locationId} />
            </>
          )}

          {error && <div className='alert alert-danger mt-3'>{error}</div>}

          {/* Se avisa antes y no despues: quien llega aqui con tres envios
              esta haciendo tres pedidos, y enterarse al confirmar sorprende. */}
          <p className='checkout-note font-light'>
            Cada envío sale por separado y lleva su propio pedido.
          </p>

          <button
            type='button'
            className='btn btn-primary btn-full'
            disabled={isLoading || !locationId}
            onClick={confirmar}
          >
            {isLoading ? 'Confirmando...' : 'Confirmar pedido'}
          </button>

          <Link href='/cart' className='checkout-back font-light'>
            Volver al carrito
          </Link>
        </aside>
      </div>
    </>
  );
};

export default CheckoutScreen;
