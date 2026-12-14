'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useReorderMutation } from '../api/ordersApi';

/* "Volver a comprar": pasa al carrito lo de un pedido anterior, con los precios
   y la disponibilidad de hoy, y lleva al carrito para revisarlo. No confirma
   nada: la compra se decide alla. Lo usan la lista y la ficha del pedido.

   Recibe uno o varios pedidos: los envios de una compra se vuelven a comprar
   juntos, y el aviso da el total de todos. */
export const useReorder = () => {
  const [reorder, { isLoading }] = useReorderMutation();
  const router = useRouter();

  const volverAComprar = async (orderIds: string | string[]) => {
    const ids = Array.isArray(orderIds) ? orderIds : [orderIds];
    try {
      let added = 0;
      let skipped = 0;
      for (const id of ids) {
        const resultado = (await reorder(id).unwrap()).data;
        added += resultado.added;
        skipped += resultado.skipped;
      }
      if (added === 0) {
        toast.error(
          ids.length === 1
            ? 'Ninguno de los productos de este pedido está disponible actualmente.'
            : 'Ninguno de los productos de esta compra está disponible actualmente.',
        );
        return;
      }
      const agregados = `Se ${added === 1 ? 'agregó 1 producto' : `agregaron ${added} productos`} al carrito con los precios vigentes.`;
      toast.success(
        skipped > 0
          ? `${agregados} ${skipped === 1 ? '1 producto ya no está disponible' : `${skipped} productos ya no están disponibles`}.`
          : agregados,
      );
      router.push('/cart');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'No se pudieron agregar los productos al carrito.'));
    }
  };

  return { volverAComprar, isLoading };
};
