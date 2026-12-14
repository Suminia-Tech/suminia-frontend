'use client';

import type { ComponentType } from 'react';

import { Image as ImageIcon } from 'react-feather';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { presentationLabel } from '@/shared/lib/presentation';
import { SkeletonRows } from '@/shared/ui';

import { useGetProductsQuery } from '../../api/productsApi';
import { featuredPresentation, formatPrice, getPrimaryImage } from '../../lib/productLabels';
import type { BuyableFormatProps } from '../public/PublicProductScreen';

/* Los productos que salen en el mismo envio que uno del carrito: los que
   suman para alcanzar el envio gratuito.

   Se piden por un producto del envio y no por el proveedor, porque el
   comprador no sabe quien despacha; la respuesta tampoco lo dice. El boton de
   agregar lo pone el carrito, que es de otro modulo. */

const LIMITE = 20;

export const EligibleProductsList = ({
  anchorProductId,
  Action,
}: {
  anchorProductId: string;
  Action?: ComponentType<BuyableFormatProps>;
}) => {
  const { data, isLoading, isError, error } = useGetProductsQuery({
    page: 1,
    limit: LIMITE,
    sort: 'name',
    sortDirection: 'asc',
    filter: { shipmentOf: anchorProductId },
  });

  if (isLoading) return <SkeletonRows rows={4} thumb />;
  if (isError) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(error, 'No se pudieron cargar los productos elegibles.')}
      </div>
    );
  }

  const productos = (data?.data.data ?? []).filter((p) => featuredPresentation(p)?.price != null);
  if (productos.length === 0) {
    return (
      <p className='font-light'>No hay otros productos disponibles para este envío.</p>
    );
  }

  return (
    <ul className='eligible-list'>
      {productos.map((product) => {
        const formato = featuredPresentation(product)!;
        const imagen = getPrimaryImage(product);
        return (
          <li className='eligible-item' key={product.id}>
            <div className='eligible-item-image'>
              {imagen ? (
                /* eslint-disable-next-line @next/next/no-img-element -- las
                   imagenes viven en S3 y next/image exigiria declarar el bucket. */
                <img src={imagen.url} alt={imagen.alt ?? product.name} />
              ) : (
                <ImageIcon size={18} />
              )}
            </div>
            <div className='eligible-item-text'>
              <strong>{product.name}</strong>
              <small className='font-light'>
                {presentationLabel(formato.name, formato.packaging)}
              </small>
              <span>{formatPrice(formato.price as number, formato.currency)}</span>
            </div>
            {Action && (
              <Action
                productName={product.name}
                formats={[
                  {
                    presentationId: formato.id,
                    name: formato.name,
                    packaging: formato.packaging,
                    price: formato.price,
                    currency: formato.currency,
                    minOrderQuantity: formato.minOrderQuantity,
                    orderMultiple: formato.orderMultiple,
                    stock: formato.stock,
                    priceTiers: formato.priceTiers ?? [],
                  },
                ]}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default EligibleProductsList;
