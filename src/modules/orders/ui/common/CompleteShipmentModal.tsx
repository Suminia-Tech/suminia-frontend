'use client';

import { useContext, useState } from 'react';

import Link from 'next/link';
import { CheckCircle } from 'react-feather';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import { useGetOrderPreviewQuery } from '../../api/ordersApi';
import { EligibleContext, pesos, ShipmentProgressBar } from './shipmentShared';

/* "Completa tu pedido": los productos que salen en el mismo envio, para
   alcanzar el envio gratuito sin salir del carrito.

   Las cifras salen de la vista previa del pedido, que se recalcula con cada
   producto que se agrega: lo que falta, el costo del envio y lo agregado desde
   que se abrio el panel. El envio se sigue por su clave y no por su numero,
   que es solo el orden en el carrito. */

export const CompleteShipmentModal = ({
  shipmentKey,
  anchorProductId,
  label,
  onClose,
}: {
  shipmentKey: string;
  anchorProductId: string;
  label: string;
  onClose: () => void;
}) => {
  const slots = useContext(EligibleContext);
  const { data, isFetching } = useGetOrderPreviewQuery('');
  const shipment = data?.data.suppliers.find((s) => s.shipmentKey === shipmentKey);
  /* Lo que llevaba el envio al abrir, para decir cuanto se ha agregado. */
  const [inicial] = useState(() => shipment?.subtotal ?? 0);

  const subtotal = shipment?.subtotal ?? inicial;
  const costo = shipment?.shippingCost ?? 0;
  const falta = shipment?.missingForFreeShipping ?? null;
  const meta = shipment?.freeShippingFrom ?? null;
  const catalogo = `/catalog?shipmentOf=${anchorProductId}&shipment=${encodeURIComponent(label)}`;

  return (
    <Modal
      className='add-address-modal complete-shipment-modal modal-sticky-footer'
      centered
      scrollable
      isOpen
      toggle={onClose}
    >
      <ModalHeader toggle={onClose}></ModalHeader>

      <ModalBody>
        <div className='box-head'>
          <h3>Completa tu pedido</h3>
        </div>
        <p className='font-light complete-shipment-intro'>
          Agrega productos que se despachan en el {label} y obtén el beneficio de
          envío gratuito.
        </p>

        <div className={`complete-shipment-status${isFetching ? ' is-loading' : ''}`}>
          {falta !== null && meta !== null ? (
            <>
              <p>
                Agrega desde <strong>{pesos(falta)}</strong> para obtener envío gratuito.
              </p>
              <ShipmentProgressBar label={label} reached={Math.max(0, meta - falta)} goal={meta} />
            </>
          ) : (
            <p className='shipment-free'>
              <CheckCircle size={14} />
              El {label} cuenta con envío gratuito.
            </p>
          )}
        </div>

        <h4 className='complete-shipment-subhead'>Productos elegibles para este envío</h4>
        {slots && <slots.List anchorProductId={anchorProductId} Action={slots.Action} />}

        <ul className='cart-summary-lines complete-shipment-totals'>
          <li>
            <span className='font-light'>Productos adicionales</span>
            <span>{pesos(Math.max(0, subtotal - inicial))}</span>
          </li>
          <li>
            <span className='font-light'>Costo de envío</span>
            <span>{costo > 0 ? pesos(costo) : 'Gratis'}</span>
          </li>
          <li className='cart-summary-total'>
            <span>Subtotal más envío</span>
            <strong>{pesos(subtotal + costo)}</strong>
          </li>
        </ul>
        <p className='order-summary-note font-light'>Valores antes de IVA.</p>
      </ModalBody>

      <ModalFooter>
        <Link href={catalogo} className='btn btn-outline-secondary'>
          Ver en el catálogo
        </Link>
        <button type='button' className='btn btn-primary' onClick={onClose}>
          Volver al carrito
        </button>
      </ModalFooter>
    </Modal>
  );
};

export default CompleteShipmentModal;
