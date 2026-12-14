'use client';

import { useContext, useState, type ReactNode } from 'react';

import Link from 'next/link';
import { ArrowRight, CheckCircle, Package } from 'react-feather';

import { SkeletonRows } from '@/shared/ui';

import { useGetOrderPreviewQuery } from '../../api/ordersApi';
import type { OrderPreview } from '../../model/order.types';
import CompleteShipmentModal from './CompleteShipmentModal';
import { EligibleContext, pesos, ShipmentProgressBar } from './shipmentShared';

/* El resumen del pedido: un bloque por envio, con su envio y su entrega.

   Cada proveedor despacha por su cuenta, asi que el envio gratis se gana por
   envio y no sobre el total del carrito. El comprador no sabe quien despacha:
   el envio se describe por las categorias de lo que lleva.

   Donde falta poco para el envio gratis se enseña cuanto, con una barra y un
   enlace a los productos que suman a ese mismo envio: es lo que hace que
   alguien agregue una caja mas en vez de pagar el envio.

   Lo calcula el backend para la sede indicada o, sin ella, para la
   predeterminada. Si no se puede calcular —un envio que no llega a esa
   ciudad—, se pinta `fallback`: el motivo lo dice el carrito o el checkout. */

type Shipment = OrderPreview['suppliers'][number];


/* "Guantes, jeringas y catéteres": la primera con mayuscula, el resto como
   va en una frase. */
const describe = (categories: string[]) => {
  if (categories.length === 0) return null;
  const [primera, ...resto] = categories.map((c, i) =>
    i === 0 ? c : c.charAt(0).toLowerCase() + c.slice(1),
  );
  if (resto.length === 0) return primera;
  return `${[primera, ...resto.slice(0, -1)].join(', ')} y ${resto[resto.length - 1]}`;
};

const plazo = ({ min, max }: { min: number; max: number }) => {
  if (max === 0) return 'mismo día';
  const dias = (n: number) => (n === 1 ? 'día hábil' : 'días hábiles');
  return min === max ? `${max} ${dias(max)}` : `${min} a ${max} ${dias(max)}`;
};

const FreeShippingProgress = ({ shipment }: { shipment: Shipment }) => {
  const slots = useContext(EligibleContext);
  const [abierto, setAbierto] = useState(false);
  const meta = shipment.freeShippingFrom!;
  const falta = shipment.missingForFreeShipping!;
  const catalogo = `/catalog?shipmentOf=${shipment.anchorProductId}&shipment=${encodeURIComponent(shipment.label)}`;

  return (
    <div className='shipment-progress'>
      <p>
        Agrega <strong>{pesos(falta)}</strong> en productos elegibles y obtén
        envío gratuito.
      </p>
      <ShipmentProgressBar label={shipment.label} reached={Math.max(0, meta - falta)} goal={meta} />
      {/* Con la lista a mano —en el carrito— se abre el panel; si no, el
          catalogo filtrado. */}
      {slots ? (
        <button
          type='button'
          className='shipment-progress-link'
          onClick={() => setAbierto(true)}
        >
          Ver productos elegibles <ArrowRight size={14} />
        </button>
      ) : (
        <Link href={catalogo} className='shipment-progress-link'>
          Ver productos elegibles <ArrowRight size={14} />
        </Link>
      )}
      {abierto && (
        <CompleteShipmentModal
          shipmentKey={shipment.shipmentKey}
          anchorProductId={shipment.anchorProductId}
          label={shipment.label}
          onClose={() => setAbierto(false)}
        />
      )}
    </div>
  );
};

/* Si el envio ya es gratuito o cuanto le falta. Nada si el proveedor no
   ofrece envio gratuito por monto. */
const FreeShippingStatus = ({ shipment }: { shipment: Shipment }) => {
  if (shipment.freeShippingFrom === null) return null;
  if (shipment.shippingCost === 0) {
    return (
      <p className='shipment-free'>
        <CheckCircle size={14} />
        Tu pedido cuenta con envío gratuito.
      </p>
    );
  }
  return shipment.missingForFreeShipping !== null ? (
    <FreeShippingProgress shipment={shipment} />
  ) : null;
};

/* El mismo estado dentro de un grupo del carrito: ahi es donde el comprador
   decide si agrega algo mas a ese envio. Se busca por la etiqueta, que el
   carrito y la vista previa numeran en el mismo orden. Comparte la consulta
   con el resumen, de modo que no hace otra peticion. */
export const ShipmentFreeShipping = ({ label }: { label: string }) => {
  const { data } = useGetOrderPreviewQuery('');
  const shipment = data?.data.suppliers.find((s) => s.label === label);
  if (!shipment || shipment.freeShippingFrom === null) return null;
  return (
    <div className='cart-group-shipping'>
      <FreeShippingStatus shipment={shipment} />
    </div>
  );
};

interface OrderSummaryProps {
  /** La sede de entrega; sin ella, la predeterminada de la empresa. */
  locationId?: string;
  /** Lo que se pinta si el envio no se puede calcular. */
  fallback?: ReactNode;
  /* En el carrito la barra va en cada grupo, y aqui no se repite. */
  withProgress?: boolean;
}

export const OrderSummary = ({
  locationId = '',
  fallback = null,
  withProgress = true,
}: OrderSummaryProps) => {
  const { data, isLoading, isFetching, isError } = useGetOrderPreviewQuery(locationId);
  const preview = data?.data;

  if (isLoading) return <SkeletonRows rows={4} />;
  if (isError || !preview) return <>{fallback}</>;

  return (
    <div className={`order-summary${isFetching ? ' is-loading' : ''}`}>
      {preview.city && (
        <p className='order-summary-city font-light'>
          {/* "Bogotá, D.C." ya termina en punto. */}
          Envío calculado para la entrega en {preview.city.replace(/\.$/, '')}.
        </p>
      )}

      <ul className='shipment-list'>
        {preview.suppliers.map((shipment) => {
          const descripcion = describe(shipment.categories);
          const gratis = shipment.shippingCost === 0;

          return (
            <li className='shipment' key={shipment.key}>
              <div className='shipment-head'>
                <Package size={16} />
                <strong>{shipment.label}</strong>
                <span className={`shipment-cost${gratis ? ' is-free' : ''}`}>
                  {gratis ? 'Gratis' : pesos(shipment.shippingCost)}
                </span>
              </div>

              {descripcion && <p className='shipment-meta font-light'>{descripcion}</p>}
              <p className='shipment-meta'>Productos: {pesos(shipment.subtotal)}</p>
              {shipment.deliveryDays && (
                <p className='shipment-meta font-light'>
                  Entrega: {plazo(shipment.deliveryDays)}
                </p>
              )}

              {withProgress && <FreeShippingStatus shipment={shipment} />}
            </li>
          );
        })}
      </ul>

      <ul className='cart-summary-lines'>
        <li>
          <span className='font-light'>Subtotal de productos</span>
          <span>{pesos(preview.subtotal)}</span>
        </li>
        <li>
          <span className='font-light'>Costos de envío</span>
          <span>{preview.shipping > 0 ? pesos(preview.shipping) : 'Gratis'}</span>
        </li>
        <li>
          <span className='font-light'>IVA</span>
          <span>{pesos(preview.tax)}</span>
        </li>
        <li className='cart-summary-total'>
          <span>Total a pagar</span>
          <strong>{pesos(preview.total)}</strong>
        </li>
      </ul>

      <p className='order-summary-note font-light'>
        El valor de los productos y la meta del envío gratuito se expresan antes
        de IVA.
      </p>
    </div>
  );
};

export default OrderSummary;
