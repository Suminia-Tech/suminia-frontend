'use client';

import { useContext, useState, type ReactNode } from 'react';

import Link from 'next/link';
import { ArrowRight, CheckCircle, MapPin, Package } from 'react-feather';

import { useDeliveryLocationId } from '@/shared/hooks/useStorePreferences';
import { formatDay } from '@/shared/lib/dates';
import { deliveryPicker } from '@/shared/lib/deliveryPicker';

import { SkeletonRows } from '@/shared/ui';

import { useGetOrderPreviewQuery } from '../../api/ordersApi';
import type { OrderPreview } from '../../model/order.types';
import CompleteShipmentModal from './CompleteShipmentModal';
import { EligibleContext, pesos, ShipmentProgressBar } from './shipmentShared';

/* El resumen del pedido: un bloque por envio, con su envio y su entrega.

   Cada proveedor despacha por su cuenta, asi que el envio gratis se gana por
   envio y no sobre el total del carrito. El comprador no sabe quien despacha:
   el envio se describe por las categorias de lo que lleva.

   Donde falta para el envio gratis se enseña con una barra y un enlace a los
   productos que suman a ese mismo envio: es lo que hace que alguien agregue
   una caja mas en vez de pagar el envio. La meta no se da como cifra exacta:
   el proveedor la fija sobre sus precios y cada categoria lleva su propio
   incremento, de modo que lo que falta en precio de venta depende de que se
   agregue. Se dice "desde", con la estimacion del backend.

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

/* Si se confirma ahora: "Entrega el mismo día, 16 de diciembre de 2026" o
   "Entrega estimada entre el 18 y el 22 de diciembre de 2026". */
const entregaEstimada = ({ sameDay, from, to }: { sameDay: boolean; from: string; to: string }) => {
  if (sameDay) return `Entrega el mismo día, ${formatDay(from)}`;
  return from === to
    ? `Entrega estimada el ${formatDay(from)}`
    : `Entrega estimada entre el ${formatDay(from)} y el ${formatDay(to)}`;
};

const FreeShippingProgress = ({ shipment }: { shipment: Shipment }) => {
  const slots = useContext(EligibleContext);
  const [abierto, setAbierto] = useState(false);
  const meta = shipment.freeShippingFrom!;
  const falta = shipment.missingForFreeShipping!;
  const catalogo = `/catalog?shipmentOf=${shipment.anchorProductId}&shipment=${encodeURIComponent(shipment.label)}`;

  return (
    <div className='shipment-progress'>
      <p className='shipment-progress-title'>Estás cerca de obtener envío gratis</p>
      <ShipmentProgressBar label={shipment.label} reached={Math.max(0, meta - falta)} goal={meta} />
      <p>
        Agrega desde {pesos(falta)} en productos seleccionados de este grupo de envío para
        obtener envío gratuito.
      </p>
      {/* Con la lista a mano —en el carrito— se abre el panel; si no, el
          catalogo filtrado. */}
      {slots ? (
        <button
          type='button'
          className='shipment-progress-link'
          onClick={() => setAbierto(true)}
        >
          Ver productos que aplican al envío gratuito <ArrowRight size={14} />
        </button>
      ) : (
        <Link href={catalogo} className='shipment-progress-link'>
          Ver productos que aplican al envío gratuito <ArrowRight size={14} />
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
  const { data } = useGetOrderPreviewQuery(useDeliveryLocationId());
  const shipment = data?.data.suppliers.find((s) => s.label === label);
  if (!shipment) return null;

  /* Cumplido, se dice con la misma pieza que lo que falta —titulo, barra y
     texto— y no con una linea suelta: es la noticia que el comprador estaba
     buscando, y una frase pequeña bajo los productos pasaba desapercibida. */
  if (shipment.shippingCost === 0) {
    return (
      <div className='cart-group-shipping'>
        <div className='shipment-progress is-done'>
          <p className='shipment-progress-title'>
            <CheckCircle size={15} />
            Este envío cuenta con envío gratuito
          </p>
          {shipment.freeShippingFrom !== null && (
            <>
              <ShipmentProgressBar label={shipment.label} reached={1} goal={1} />
              <p>
                Se cumplió el monto mínimo de {pesos(shipment.freeShippingFrom)} antes de IVA
                para el envío gratuito.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (shipment.freeShippingFrom === null) return null;
  return (
    <div className='cart-group-shipping'>
      <FreeShippingStatus shipment={shipment} />
    </div>
  );
};

/* El resumen economico de un envio, al pie de su grupo del carrito: cada
   envio es un pedido aparte, con su propio IVA y su propio costo de envio, y
   el comprador tiene que poder leer cuanto cuesta cada uno sin sumar. */
export const ShipmentTotals = ({ label }: { label: string }) => {
  const { data } = useGetOrderPreviewQuery(useDeliveryLocationId());
  const shipment = data?.data.suppliers.find((s) => s.label === label);
  if (!shipment) return null;

  return (
    <div className='shipment-totals'>
      <p className='shipment-totals-title'>Resumen del {label.toLocaleLowerCase('es')}</p>
      <ul className='cart-summary-lines'>
        <li>
          <span className='font-light'>Subtotal de productos</span>
          <span>{pesos(shipment.subtotal)}</span>
        </li>
        <li>
          <span className='font-light'>IVA</span>
          <span>{pesos(shipment.tax)}</span>
        </li>
        <li>
          <span className='font-light'>Costo de envío</span>
          <span className={shipment.shippingCost === 0 ? 'shipment-cost is-free' : undefined}>
            {shipment.shippingCost === 0 ? 'Gratis' : pesos(shipment.shippingCost)}
          </span>
        </li>
        <li className='cart-summary-total'>
          <span>Total del envío</span>
          <strong>{pesos(shipment.total)}</strong>
        </li>
      </ul>
    </div>
  );
};

interface OrderSummaryProps {
  /** La sede de entrega; sin ella, la predeterminada de la empresa. */
  locationId?: string;
  /** Lo que se pinta si el envio no se puede calcular. */
  fallback?: ReactNode;
  /* En el carrito cada envio ya lleva su barra y su resumen en su grupo: aqui
     van solo el destino, los conteos y los totales de la compra. */
  compact?: boolean;
  /** Las lineas del carrito: lo sabe el carrito, no la vista previa. */
  productCount?: number;
}

export const OrderSummary = ({
  locationId,
  fallback = null,
  compact = false,
  productCount,
}: OrderSummaryProps) => {
  /* Sin sede explicita —el carrito—, la elegida en "Entregar en". */
  const elegida = useDeliveryLocationId();
  const { data, isLoading, isFetching, isError } = useGetOrderPreviewQuery(
    locationId ?? elegida,
  );
  const preview = data?.data;

  if (isLoading) return <SkeletonRows rows={4} />;
  if (isError || !preview) return <>{fallback}</>;

  if (compact) {
    return (
      <div className={`order-summary${isFetching ? ' is-loading' : ''}`}>
        {preview.city && (
          <div className='order-summary-destination'>
            <MapPin size={16} />
            <span>
              <strong>Destino de entrega</strong>
              <small className='font-light'>{preview.city}</small>
            </span>
            <button
              type='button'
              className='order-summary-change'
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                deliveryPicker.open();
              }}
            >
              Cambiar
            </button>
          </div>
        )}

        <ul className='cart-summary-lines'>
          {productCount !== undefined && (
            <li>
              <span className='font-light'>Productos diferentes</span>
              <span>{productCount}</span>
            </li>
          )}
          <li>
            <span className='font-light'>Envíos</span>
            <span>{preview.suppliers.length}</span>
          </li>
          <li>
            <span className='font-light'>Subtotal de productos</span>
            <span>{pesos(preview.subtotal)}</span>
          </li>
          <li>
            <span className='font-light'>IVA</span>
            <span>{pesos(preview.tax)}</span>
          </li>
          <li>
            <span className='font-light'>Costos de envío</span>
            <span className={preview.shipping === 0 ? 'shipment-cost is-free' : undefined}>
              {preview.shipping > 0 ? pesos(preview.shipping) : 'Gratis'}
            </span>
          </li>
          <li className='cart-summary-total'>
            <span>Total a pagar</span>
            <strong>{pesos(preview.total)}</strong>
          </li>
        </ul>
      </div>
    );
  }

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
              {shipment.deliveryWindow ? (
                <p className='shipment-meta font-light'>
                  {entregaEstimada(shipment.deliveryWindow)}
                  {shipment.deliveryDays && !shipment.deliveryWindow.sameDay
                    ? ` (${plazo(shipment.deliveryDays)})`
                    : ''}
                </p>
              ) : (
                shipment.deliveryDays && (
                  <p className='shipment-meta font-light'>
                    Entrega: {plazo(shipment.deliveryDays)}
                  </p>
                )
              )}

              <FreeShippingStatus shipment={shipment} />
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
