'use client';

import { Truck } from 'react-feather';

import { useGetOrderPreviewQuery } from '../../api/ordersApi';

/* En la tarjeta del catalogo: si el producto sale en un envio del carrito que
   aun no tiene envio gratuito, y si con el se completa.

   El envio se reconoce por una clave opaca que traen el producto y la vista
   previa, sin nombrar al proveedor. Asi el comprador sigue buscando lo que de
   verdad necesita y ve de paso que tambien le sirve para el envio, en vez de
   agregar cualquier cosa solo por no pagarlo. */
export const ShipmentHint = ({ shipmentKey, amount }: { shipmentKey: string; amount: number }) => {
  const { data } = useGetOrderPreviewQuery('');
  const shipment = data?.data.suppliers.find((s) => s.shipmentKey === shipmentKey);
  if (!shipment || shipment.missingForFreeShipping === null) return null;

  return (
    <p className='catalog-card-shipment'>
      <Truck size={13} />
      {amount >= shipment.missingForFreeShipping
        ? `Con este producto obtienes envío gratuito en el ${shipment.label}.`
        : `Este producto contribuye al envío gratuito del ${shipment.label}.`}
    </p>
  );
};

export default ShipmentHint;
