'use client';

import type { ComponentType, ReactNode } from 'react';

import Link from 'next/link';
import { AlertCircle, ArrowRight, Image as ImageIcon, Info, Trash2 } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { PageSkeleton } from '@/shared/ui';
import { presentationLabel } from '@/shared/lib/presentation';
import { cantidadConUnidad, normalizeUnit } from '@/shared/lib/units';

import {
  useClearCartMutation,
  useGetCartQuery,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from '../api/cartApi';
import { useCanBuy } from '../hooks/useCanBuy';
import type { CartItem } from '../model/cart.types';
import QuantityStepper from './QuantityStepper';

/* El carrito entero, agrupado por proveedor.

   Los grupos no son una decoracion: cada proveedor despacha y factura por su
   cuenta, de modo que este carrito son tantos pedidos como bloques se vean.
   Decirlo aqui y no al confirmar evita la sorpresa de creer que se estaba
   haciendo uno solo.

   Ninguna cifra se suma en el navegador. Los subtotales, el IVA y los totales
   vienen del backend ya calculados: el numero que se enseña tiene que ser el
   que se va a cobrar, y dos sitios sumando por separado acaban discrepando. */

const pesos = (valor: number, moneda: string) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(valor);

const IVA: Record<CartItem['taxCategory'], string> = {
  IVA_19: 'IVA 19%',
  IVA_5: 'IVA 5%',
  EXENTO: 'Exento de IVA',
  EXCLUIDO: 'Excluido de IVA',
};

/* Una linea del carrito. Lleva lo que un area de compras revisa antes de
   confirmar: la marca, la referencia del fabricante y el codigo de Suminia,
   lo que trae la unidad de venta, su precio por unidad de medida y el
   tratamiento del IVA. Sin eso habia que volver a la ficha de cada producto. */
const CartLine = ({
  item,
  disabled,
  onQuantity,
  onRemove,
  Favorite,
}: {
  item: CartItem;
  disabled: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  Favorite?: ComponentType<{ productId: string }>;
}) => {
  const conDescuento = item.unitPrice < item.basePrice;
  const contenido = item.contentQuantity ?? 0;
  const medida = item.contentUnit ? normalizeUnit(item.contentUnit) : '';
  const porMedida = contenido > 1 && medida;
  const empaque = item.packaging.trim().toLocaleLowerCase('es');

  return (
    <li className='cart-line'>
      <div className='cart-line-image'>
        {item.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element -- las imagenes
             viven en S3 y next/image exigiria declarar el dominio del bucket. */
          <img src={item.imageUrl} alt={item.productName} />
        ) : (
          <ImageIcon size={22} />
        )}
      </div>

      <div className='cart-line-name'>
        <Link href={`/catalog/${item.productId}`}>{item.productName}</Link>
        <small className='font-light'>
          {[
            item.brand && `Marca ${item.brand}`,
            item.reference && `Ref. ${item.reference}`,
            item.referenceCode,
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        <small>{presentationLabel(item.presentationName, item.packaging)}</small>
        {porMedida && (
          <small className='font-light'>
            {pesos(item.unitPrice / contenido, item.currency)} por {medida}
          </small>
        )}
        <small className='cart-line-tax'>{IVA[item.taxCategory]}</small>
      </div>

      <div className='cart-line-unit'>
        {pesos(item.unitPrice, item.currency)}
        <small className='font-light'>
          {empaque ? `Por ${empaque}, antes de IVA` : 'Antes de IVA'}
        </small>
        {conDescuento && (
          <small className='cart-line-tier'>
            por volumen, antes {pesos(item.basePrice, item.currency)}
          </small>
        )}
      </div>

      <div className='cart-line-qty'>
        <QuantityStepper
          value={item.quantity}
          rules={item}
          disabled={disabled}
          onChange={onQuantity}
          label={item.productName}
        />
      </div>

      <div className='cart-line-total'>
        {pesos(item.subtotal, item.currency)}
        {porMedida && (
          <small className='font-light'>
            {cantidadConUnidad(String(item.quantity * contenido), item.contentUnit ?? '')}
          </small>
        )}
      </div>

      <div className='cart-line-actions'>
        {Favorite ? <Favorite productId={item.productId} /> : <span />}
        <button
          type='button'
          className='line-action line-remove'
          aria-label={`Eliminar ${item.productName}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <Trash2 size={13} />
          Eliminar
        </button>
      </div>
    </li>
  );
};

interface CartScreenProps {
  /* Lo que otros modulos ofrecen sobre el carrito, como la cotizacion formal.
     Lo pone la pagina —un modulo no importa otro— y se pinta solo cuando hay
     algo en el carrito. */
  extra?: ReactNode;
  /* El resumen por envio, con el costo de cada uno y lo que falta para el
     envio gratuito. Es de orders, que es quien calcula el envio; si no se
     puede calcular, pinta `fallback`, los totales del carrito. */
  Summary?: ComponentType<{ fallback?: ReactNode; compact?: boolean; productCount?: number }>;
  /* Dentro de cada grupo: cuanto le falta a ese envio para ser gratuito. Lo
     pone orders, por la misma razon. */
  GroupShipping?: ComponentType<{ label: string }>;
  /* Al pie de cada grupo: subtotal, IVA, envio y total de ese envio. Lo pone
     orders, que es quien calcula el envio; sin el, solo el subtotal. */
  GroupTotals?: ComponentType<{ label: string }>;
  /* "Guardar en favoritos" en cada linea. Es de products; lo pone la pagina. */
  Favorite?: ComponentType<{ productId: string }>;
}

export const CartScreen = ({
  extra,
  Summary,
  GroupShipping,
  GroupTotals,
  Favorite,
}: CartScreenProps = {}) => {
  const { canBuy, hydrated, reason } = useCanBuy();
  const { data, isLoading, isError, error } = useGetCartQuery(undefined, {
    skip: !hydrated || !canBuy,
  });

  const [updateItem, updateState] = useUpdateCartItemMutation();
  const [removeItem, removeState] = useRemoveCartItemMutation();
  const [clearCart, clearState] = useClearCartMutation();

  const ocupado =
    updateState.isLoading || removeState.isLoading || clearState.isLoading;

  const ejecuta = async (accion: () => Promise<unknown>, fallo: string) => {
    try {
      await accion();
    } catch (err) {
      toast.error(extractErrorMessage(err, fallo));
    }
  };

  if (!hydrated || isLoading) {
    return <PageSkeleton variant='detail' />;
  }

  /* Quien no puede comprar no tiene carrito. No es un error: es que todavia no
     le toca, y cada motivo se cuenta distinto. Decirle "registra tu empresa" a
     quien ya la registro y esta esperando respuesta suena a que su solicitud se
     perdio. */
  if (!canBuy) {
    if (reason === 'pending') {
      return (
        <div className='alert alert-warning'>
          Tu empresa todavía está en revisión. En cuanto quede aprobada verás los
          precios y podrás armar tu pedido.{' '}
          <Link href='/buyer/account/company'>Ver el estado de tu solicitud</Link>
          .
        </div>
      );
    }

    if (reason === 'no-organization') {
      return (
        <div className='alert alert-secondary'>
          Tu cuenta no pertenece a ninguna empresa compradora, de modo que no
          tiene carrito.
        </div>
      );
    }

    return (
      <div className='alert alert-secondary'>
        El carrito es para empresas registradas y aprobadas.{' '}
        <Link href='/register' scroll={false}>Registra la tuya</Link> para comprar en Suminia.
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(error, 'No se pudo cargar tu carrito.')}
      </div>
    );
  }

  const cart = data.data;

  const totales = (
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
  );

  if (cart.itemCount === 0) {
    return (
      <div className='cart-empty'>
        <p className='font-light'>Tu carrito está vacío.</p>
        <Link href='/catalog' className='btn btn-primary'>
          Ver productos
        </Link>
      </div>
    );
  }

  return (
    <div className='cart-layout'>
      <div className='cart-groups'>
        {cart.groups.map((group) => (
          <section className='cart-group' key={group.key}>
            <header className='cart-group-head'>
              {/* "Envío 1", "Envío 2": el comprador no sabe quien despacha. */}
              <h3>{group.label}</h3>
              <span className='font-light'>
                {group.items.length}{' '}
                {group.items.length === 1 ? 'producto' : 'productos'}
              </span>
            </header>

            <ul className='cart-lines'>
              {group.items.map((item) => (
                <CartLine
                  key={item.id}
                  item={item}
                  disabled={ocupado}
                  Favorite={Favorite}
                  onQuantity={(quantity) =>
                    ejecuta(
                      () => updateItem({ id: item.id, quantity }).unwrap(),
                      'No se pudo cambiar la cantidad.',
                    )
                  }
                  onRemove={() =>
                    ejecuta(
                      () => removeItem(item.id).unwrap(),
                      'No se pudo quitar el producto.',
                    )
                  }
                />
              ))}
            </ul>

            {/* El minimo del envio se avisa en su grupo y no al final: es lo
                que le falta a ese pedido, no al carrito entero, y enterarse al
                confirmar obliga a volver atras. */}
            {!group.meetsMinimum && group.minOrderValue !== null && (
              <div className='cart-group-shipping'>
                <div className='shipment-progress is-warning'>
                  <p className='shipment-progress-title'>
                    <AlertCircle size={15} />
                    Este envío no alcanza el pedido mínimo
                  </p>
                  <div
                    className='shipment-progress-bar'
                    role='progressbar'
                    aria-valuenow={Math.round((group.subtotal / group.minOrderValue) * 100)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Avance hacia el pedido mínimo del ${group.label}`}
                  >
                    <span
                      style={{
                        width: `${Math.min(100, (group.subtotal / group.minOrderValue) * 100)}%`,
                      }}
                    />
                  </div>
                  <p>
                    El pedido mínimo de este envío es de{' '}
                    {pesos(group.minOrderValue, cart.currency)} antes de IVA. Agrega desde{' '}
                    <strong>
                      {pesos(group.minOrderValue - group.subtotal, cart.currency)}
                    </strong>{' '}
                    en productos de este grupo de envío para continuar con la compra.
                  </p>
                  <Link
                    href={`/catalog?shipmentOf=${group.items[0].productId}&shipment=${encodeURIComponent(group.label)}`}
                    className='shipment-progress-link'
                  >
                    Ver productos de este envío <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}

            {GroupShipping && <GroupShipping label={group.label} />}

            {GroupTotals ? (
              <GroupTotals label={group.label} />
            ) : (
              <footer className='cart-group-foot'>
                <span className='font-light'>Subtotal {group.label}</span>
                <strong>{pesos(group.subtotal, cart.currency)}</strong>
              </footer>
            )}
          </section>
        ))}
      </div>

      <div className='cart-aside'>
        <aside className='cart-summary'>
          <div className='box-head'>
            <h3>Resumen de compra</h3>
          </div>

          {Summary ? (
            <Summary
              fallback={totales}
              compact={Boolean(GroupShipping)}
              productCount={cart.groups.reduce((suma, group) => suma + group.items.length, 0)}
            />
          ) : (
            totales
          )}

          {cart.groups.some((group) => !group.meetsMinimum) && (
            <p className='cart-summary-warn'>
              <AlertCircle size={14} />
              Algún envío no alcanza su pedido mínimo.
            </p>
          )}

          {/* Deshabilitado si algun envio no llega a su minimo: dejar pulsar
              para que el servidor lo rechace seria pasear al comprador. */}
          <Link
            href='/checkout'
            className={`btn btn-primary btn-full btn-with-icon${
              cart.groups.some((group) => !group.meetsMinimum) ? ' disabled' : ''
            }`}
          >
            Continuar compra <ArrowRight size={15} />
          </Link>

          {extra}
        </aside>

        {/* Fuera de la caja del resumen y debajo de ella: es una accion sobre
            todo el carrito, y arriba de los envios descuadraba la primera
            tarjeta frente al resumen. */}
        <div className='cart-aside-foot'>
          <button
            type='button'
            className='line-action line-remove'
            disabled={ocupado}
            onClick={() =>
              ejecuta(() => clearCart().unwrap(), 'No se pudo vaciar el carrito.')
            }
          >
            <Trash2 size={13} />
            Vaciar carrito
          </button>
        </div>

        {/* Quien llega sin conocer Suminia ve dos envios, uno con costo y otro
            gratis, y no entiende por que. Se explica una vez, debajo del
            resumen y sin caja —arriba de los envios rompia la simetria con el
            resumen—, y solo cuando hay mas de un envio. */}
        {cart.groups.length > 1 && (
          <div className='cart-shipments-notice'>
            <Info size={14} />
            <div>
              <p className='cart-shipments-notice-title'>
                Tu compra se despacha en {cart.groups.length} envíos
              </p>
              <p>
                Suminia reúne en una sola compra productos de distintos
                proveedores. Cada envío sale del centro de distribución de un
                proveedor y tiene sus propias condiciones: pedido mínimo, costo
                de envío y monto para el envío gratuito. Por eso un envío puede
                tener costo y otro no.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartScreen;
