'use client';

import Link from 'next/link';
import type { ComponentType } from 'react';
import { Clock, Image as ImageIcon, Truck } from 'react-feather';

import { usePricesWithTax } from '@/shared/hooks/useStorePreferences';

import {
  featuredPresentation,
  formatPrice,
  cardShipping,
  getPrimaryImage,
  unitPriceText,
} from '../../lib/productLabels';
import { priceWithTax, taxLabel, taxRate } from '../../lib/tax';
import type { Product } from '../../model/product.types';
import type { BuyableFormatProps } from '../public/PublicProductScreen';
import { Price } from './Price';

/* La tarjeta de producto, una sola para los tres sitios que la pintan: el
   catalogo publico, el del comprador y la portada. Estaba copiada en los tres y
   ya se habian separado.

   Que lleva y por que. Quien compra insumos medicos no reconoce un producto por
   la foto —un frasco blanco se parece a otro frasco blanco— sino por lo que
   dice al lado:

     - el principio activo con su concentracion, que es como se pide un
       medicamento cuando da igual la marca;
     - cuantos formatos hay, que anticipa si existe la presentacion que necesita
       antes de entrar;
     - cuantos proveedores lo venden, que es la razon de estar en un mercado y
       no en una tienda.

   El titulo se corta a dos lineas y el precio se ancla abajo: si no, un nombre
   largo empuja el precio y las tarjetas de una misma fila dejan de alinearse. */

interface ProductCardProps {
  product: Product;
  /** A donde lleva. Cambia entre el area del comprador y lo publico. */
  href: string;
  /** El boton de agregar al carrito, que pone el modulo del carrito: este
      modulo no puede importarlo. Lo pasa la pagina. */
  CardAction?: ComponentType<BuyableFormatProps>;
  /** Si el producto suma al envio gratuito de un envio del carrito. Lo pone
      orders, que es quien sabe del envio; lo pasa la pagina. */
  CardNote?: ComponentType<ShipmentNoteProps>;
}

export interface ShipmentNoteProps {
  shipmentKey: string;
  /** Lo que suma agregarlo en la cantidad minima, antes de IVA. */
  amount: number;
}

const principiosResumen = (product: Product): string | null => {
  const principios = product.catalogMedicine?.principiosActivos;
  if (!principios || principios.length === 0) return null;

  return principios
    .map((principio) =>
      [principio.nombre, principio.cantidad, principio.unidad]
        .filter(Boolean)
        .join(' '),
    )
    .join(' + ');
};

export const ProductCard = ({ product, href, CardAction, CardNote }: ProductCardProps) => {
  const image = getPrimaryImage(product);
  const principios = principiosResumen(product);
  const formatos = product.presentations.length;
  /* El precio de una presentacion concreta, y debajo su equivalente por
     unidad: el rango "$9.600 – $28.000" no decia cuanto cuesta cada cosa. */
  const destacada = featuredPresentation(product);
  /* Con IVA o sin el, como lo eligio quien compra en el catalogo. Sin IVA por
     omision. Solo cambia lo que se lee: el carrito y la orden siguen igual. */
  const conIva = usePricesWithTax();
  const gravado = taxRate(product.taxCategory) > 0;
  const base = destacada?.price ?? null;
  const precio = base !== null && conIva ? priceWithTax(base, product.taxCategory) : base;
  const notaIva = gravado ? (conIva ? 'IVA incluido' : '+ IVA') : taxLabel(product.taxCategory);
  /* "$90.275 / caja": a que corresponde el precio. */
  const empaque = destacada?.packaging.trim().toLocaleLowerCase('es') ?? '';
  const envio = cardShipping(product);

  const card = (
    <Link href={href} className='catalog-card'>
      <div className='catalog-card-media'>
        {image ? (
          /* eslint-disable-next-line @next/next/no-img-element -- las imagenes
             viven en S3 y next/image exigiria declarar el dominio del bucket en
             la configuracion. */
          <img src={image.url} alt={image.alt ?? product.name} />
        ) : (
          <ImageIcon size={22} />
        )}

        {/* Solo los medicamentos se marcan: son la minoria y la distincion
            importa. Etiquetar tambien los insumos, que son casi todo, seria
            repetir lo evidente en cada tarjeta. */}
        {product.type === 'MEDICINE' && (
          <span className='catalog-card-tag'>Medicamento</span>
        )}
      </div>

      <div className='catalog-card-body'>
        {product.categoryName && (
          <span className='catalog-card-category font-light'>{product.categoryName}</span>
        )}
        <h5>{product.name}</h5>

        {/* Para un medicamento, esto pesa mas que el nombre comercial: es como
            se pide cuando da igual la marca. */}
        {principios && <p className='catalog-card-principios'>{principios}</p>}

        <p className='font-light catalog-card-supplier'>
          {[product.brand, `Ref. ${product.referenceCode}`].filter(Boolean).join(' · ')}
        </p>

        <div className='catalog-card-foot'>
          {destacada && (
            <span className='catalog-card-presentation'>{destacada.name}</span>
          )}
          <strong>
            {precio !== null && destacada ? (
              <>
                {formatPrice(precio, destacada.currency)}
                {empaque && <small className='font-light'> / {empaque}</small>}
              </>
            ) : (
              <Price value={null} />
            )}
          </strong>
          {precio !== null && (
            <span className='catalog-card-tax font-light'>{notaIva}</span>
          )}
          {destacada &&
            unitPriceText(precio, destacada.contentQuantity, destacada.contentUnit) && (
              <span className='catalog-card-unit font-light'>
                {unitPriceText(
                  precio,
                  destacada.contentQuantity,
                  destacada.contentUnit,
                  destacada.currency,
                )}
              </span>
            )}
          {/* Solo cuando hay para elegir: "1 presentación" no decia nada. */}
          {formatos > 1 && (
            <span className='catalog-card-meta font-light'>
              {formatos} presentaciones disponibles
            </span>
          )}

          {product.offerCount > 1 && (
            <span className='catalog-card-offers'>
              {product.offerCount} ofertas
            </span>
          )}
        </div>

        {/* El envio y la entrega solo junto a un precio: a quien no ve precios
            no le sirven, y los montos son de venta. */}
        {precio !== null && (envio.envio || envio.entrega) && (
          <ul className='catalog-card-shipping'>
            {envio.envio && (
              <li className={envio.gratis ? 'is-free' : undefined}>
                <Truck size={13} />
                {envio.envio}
              </li>
            )}
            {envio.entrega && (
              <li>
                <Clock size={13} />
                {envio.entrega}
              </li>
            )}
          </ul>
        )}

        {CardNote && product.shipmentKey && precio !== null && destacada && (
          <CardNote
            shipmentKey={product.shipmentKey}
            amount={precio * Math.max(1, destacada.minOrderQuantity)}
          />
        )}
      </div>
    </Link>
  );

  if (!CardAction || !destacada) return card;

  /* El boton va encima de la imagen y fuera del enlace: un boton dentro de un
     enlace no es HTML valido, y su clic navegaria a la ficha. */
  return (
    <div className='catalog-card-wrap'>
      {card}
      <div className='catalog-card-action'>
        <CardAction
          productName={product.name}
          formats={[
            {
              presentationId: destacada.id,
              name: destacada.name,
              packaging: destacada.packaging,
              price: destacada.price,
              currency: destacada.currency,
              minOrderQuantity: destacada.minOrderQuantity,
              orderMultiple: destacada.orderMultiple,
              stock: destacada.stock,
              priceTiers: destacada.priceTiers ?? [],
            },
          ]}
        />
      </div>
    </div>
  );
};

export default ProductCard;
