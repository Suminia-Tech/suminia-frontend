'use client';

import Link from 'next/link';
import { Fragment } from 'react';
import { ArrowRight, Package } from 'react-feather';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDate } from '@/shared/lib/dates';
import { canOperate } from '@/shared/lib/organizationAccess';
import { PageHeader, PageSkeleton, Pagination } from '@/shared/ui';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import {
  useGetOrderMetricsQuery,
  useGetOrderSummaryQuery,
  useGetOrdersQuery,
} from '../../api/ordersApi';
import {
  displayStatus,
  formatDeliveryDate,
  paymentSummary,
  TONE_PILL,
} from '../../lib/orderStatus';
import {
  EMPTY_STAFF_FILTERS,
  monthLabel,
  monthOf,
  toFilterParams,
  type StaffOrderFilters,
} from '../../lib/staffFilters';
import type { Order, OrderStatus } from '../../model/order.types';
import {
  EMPTY_BUYER_FILTERS,
  EMPTY_ORDERS_LIST,
  setOrdersBuyerFilters,
  setOrdersPage,
  setOrdersStaffFilters,
  setOrdersStatus,
} from '../../model/ordersListSlice';
import type { BuyerOrderFilters } from '../../model/ordersListSlice';
import StaffOrderFiltersPanel from '../staff/StaffOrderFiltersPanel';
import SupplierOrdersToolbar from '../supplier/SupplierOrdersToolbar';

/* Los pedidos: los que hizo la empresa si es compradora, los que le hicieron si
   es proveedora, y todos si quien mira es personal de Suminia.

   Es una sola pantalla para los tres porque la lista es la misma —numero, la
   otra empresa, fecha, estado y total— y lo que cambia es a quien se nombra y a
   donde lleva cada fila. Con tres copias, añadir una columna obligaria a
   acordarse de las tres.

   No hace falta filtrar por empresa: el backend devuelve lo que a cada quien le
   toca, porque el alcance va en la consulta. Aqui no se decide quien ve que.

   Para el personal interno la lista es otra cosa. No es un tablero de trabajo
   —no puede mover un pedido, el backend se lo prohibe con un 403 explicito—
   sino la cuenta de lo que se movio: quien le compro a quien y cuanto deja cada
   pedido. Por eso ahi se nombran las dos empresas y aparece la comision, que el
   backend le manda y a los otros dos no. */

export type OrderSide = 'buyer' | 'supplier' | 'staff';

const COPY: Record<
  OrderSide,
  { titulo: string; descripcion: string; vacio: string; basePath: string }
> = {
  buyer: {
    titulo: 'Mis pedidos',
    descripcion: 'Consulta tus pedidos y haz seguimiento a sus entregas.',
    vacio: 'Todavía no has hecho ningún pedido.',
    basePath: '/buyer/orders',
  },
  supplier: {
    titulo: 'Órdenes de compra',
    descripcion: 'Las órdenes de compra que te ha emitido Suminia y las que faltan por despachar.',
    vacio: 'Todavía no tienes órdenes de compra.',
    basePath: '/supplier/orders',
  },
  staff: {
    titulo: 'Pedidos',
    descripcion:
      'Todo lo que se ha movido en Suminia y el margen que deja cada pedido.',
    vacio: 'Todavía no se ha hecho ningún pedido en Suminia.',
    basePath: '/admin/orders',
  },
};

/* Las pestañas del comprador: los pasos que ve, no los estados internos.
   "En preparacion" junta lo que todavia no sale del proveedor. Entregados y
   cerrados se separan: entregado es lo que todavia esta en plazo para
   reportar novedades; cerrado, lo que ya no. */
const ESTADOS_COMPRADOR: { value: string; label: string; filter: Record<string, string> }[] = [
  { value: '', label: 'Todos', filter: {} },
  {
    value: 'preparing',
    label: 'En preparación',
    filter: { status: 'PLACED,AWAITING_BUYER,CONFIRMED' },
  },
  { value: 'shipped', label: 'Despachados', filter: { status: 'SHIPPED' } },
  { value: 'delivered', label: 'Entregados', filter: { buyerClosed: 'false' } },
  { value: 'closed', label: 'Cerrados', filter: { buyerClosed: 'true' } },
  { value: 'cancelled', label: 'Cancelados', filter: { status: 'CANCELLED,REJECTED' } },
];

const ESTADOS: { value: OrderStatus | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'PLACED', label: 'Esperando confirmación' },
  { value: 'AWAITING_BUYER', label: 'Disponibilidad parcial' },
  { value: 'CONFIRMED', label: 'Confirmados' },
  { value: 'SHIPPED', label: 'En camino' },
  { value: 'DELIVERED', label: 'Entregados' },
  { value: 'CANCELLED', label: 'Cancelados' },
  { value: 'REJECTED', label: 'Rechazados' },
];

/* Las del proveedor, con los nombres de su orden de compra: lo que tiene por
   confirmar y lo que esta preparando. Entregadas y cerradas se separan como
   en el comprador, pero con la regla del proveedor: cerrada es la que Suminia
   ya le pago. */
const ESTADOS_PROVEEDOR: { value: string; label: string; filter: Record<string, string> }[] = [
  { value: '', label: 'Todas', filter: {} },
  { value: 'PLACED', label: 'Por confirmar', filter: { status: 'PLACED' } },
  { value: 'AWAITING_BUYER', label: 'Novedad reportada', filter: { status: 'AWAITING_BUYER' } },
  { value: 'CONFIRMED', label: 'En preparación', filter: { status: 'CONFIRMED' } },
  { value: 'SHIPPED', label: 'Despachadas', filter: { status: 'SHIPPED' } },
  { value: 'DELIVERED', label: 'Entregadas', filter: { supplierClosed: 'false' } },
  { value: 'closed', label: 'Cerradas', filter: { supplierClosed: 'true' } },
  { value: 'CANCELLED', label: 'Canceladas', filter: { status: 'CANCELLED' } },
  { value: 'REJECTED', label: 'No atendidas', filter: { status: 'REJECTED' } },
];

const PAGE_SIZE = 10;

/* Las bandejas del dinero del superadmin: la misma lista con un filtro fijo y
   su propio titulo. Ahi no hay chips de estado ni filtros de analisis: la
   bandeja ya dice que se mira. */
export type OrdersQueue = 'payments' | 'toInvoice' | 'claims' | 'refunds' | 'invoices' | 'overdue';

/* Las bandejas van en pestañas dentro de "Pagos", cada una en su ruta. Antes
   colgaban del menu lateral; ahi solo van cuando una seccion crece tanto que
   merece su propia entrada. La cabecera y las pestañas las pinta el layout
   de las bandejas (StaffPaymentsLayout), no la lista. */
export const PAYMENT_QUEUE_TABS: { key: OrdersQueue; label: string; href: string }[] = [
  { key: 'payments', label: 'Por verificar', href: '/admin/finance/payments' },
  { key: 'toInvoice', label: 'Por facturar', href: '/admin/finance/to-invoice' },
  { key: 'claims', label: 'Reclamos', href: '/admin/finance/claims' },
  { key: 'refunds', label: 'Devoluciones', href: '/admin/finance/refunds' },
  { key: 'invoices', label: 'Facturas de proveedores', href: '/admin/finance/invoices' },
  { key: 'overdue', label: 'Vencidos', href: '/admin/finance/overdue' },
];

export const QUEUES: Record<
  OrdersQueue,
  { titulo: string; descripcion: string; vacio: string; filter: Record<string, string> }
> = {
  payments: {
    titulo: 'Pagos por verificar',
    descripcion:
      'Comprobantes que subieron los compradores. Verifícalos contra el banco: el proveedor despacha cuando lo apruebes.',
    vacio: 'No hay comprobantes por verificar.',
    filter: { paymentStatus: 'SUBMITTED' },
  },
  claims: {
    titulo: 'Reclamos',
    descripcion:
      'Reclamos abiertos de compradores. Mientras no se resuelvan, el pedido no se cierra ni se le liquida al proveedor.',
    vacio: 'No hay reclamos abiertos.',
    filter: { claim: 'open' },
  },
  refunds: {
    titulo: 'Devoluciones',
    descripcion:
      'Pedidos que se cancelaron después de pagados. Reembolsa el pago al comprador y registra el comprobante.',
    vacio: 'No hay devoluciones pendientes.',
    filter: { refund: 'true' },
  },
  invoices: {
    titulo: 'Facturas de proveedores',
    descripcion: 'Pedidos despachados a los que el proveedor todavía no le adjunta su factura a Suminia.',
    vacio: 'Todos los pedidos despachados tienen la factura del proveedor.',
    filter: { invoiced: 'false' },
  },
  toInvoice: {
    titulo: 'Por facturar',
    descripcion:
      'Pedidos con el pago verificado (o a crédito) a los que Suminia todavía no les emite la factura al comprador.',
    vacio: 'No hay pedidos por facturar.',
    filter: { toInvoice: 'true' },
  },
  overdue: {
    titulo: 'Pagos vencidos',
    descripcion: 'Pedidos a crédito cuyo plazo para pagar ya pasó.',
    vacio: 'No hay pagos vencidos.',
    filter: { overdue: 'true' },
  },
};

/* Que se pidio, para el comprador y el proveedor: en lugar de la otra
   empresa, que ninguno de los dos conoce. "Guantes de nitrilo y 2 más". */
const resumenDe = (order: Order) => {
  const [primero, ...resto] = order.items;
  if (!primero) return '';
  return resto.length === 0
    ? primero.productName
    : `${primero.productName} y ${resto.length} más`;
};

/* La fecha de entrega que le importa al proveedor en la lista: la que el
   mismo estimo al despachar, o el plazo prometido al comprador mientras no
   sale. Una orden ya entregada o que no salio no tiene nada pendiente. */
const entregaPrevista = (order: Order): string | null => {
  if (['DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status)) return null;
  const fecha =
    order.status === 'SHIPPED' && order.estimatedDeliveryAt
      ? order.estimatedDeliveryAt
      : order.promisedDeliveryTo;
  return fecha ? formatDate(`${fecha.slice(0, 10)}T12:00:00Z`) : null;
};

const pesos = (valor: number, moneda: string) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(valor);

export const OrdersListScreen = ({
  side,
  queue,
}: {
  side: OrderSide;
  queue?: OrdersQueue;
}) => {
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  /* Una empresa sin aprobar no tiene ordenes, y el backend responde 403:
     se dice por que, en lugar de mostrar el error. */
  const organizationStatus = useAppSelector((state) => state.auth.user?.organizationStatus);
  const sinAprobar = side !== 'staff' && !canOperate(organizationStatus);
  const copy = queue ? { ...COPY[side], ...QUEUES[queue] } : COPY[side];
  /* La pestaña, la pagina y los filtros viven en el store: volver de un
     pedido deja la lista como estaba. */
  const dispatch = useAppDispatch();
  const clave = queue ? `queue:${queue}` : side;
  const lista = useAppSelector((state) => state.ordersList[clave]) ?? EMPTY_ORDERS_LIST;
  const { status, page, staffFilters } = lista;
  const setPage = (next: number) => dispatch(setOrdersPage({ key: clave, page: next }));
  /* Los filtros de analisis son solo del personal de Suminia: el proveedor y
     el comprador ven sus propios pedidos, y con el estado les basta. */

  const isStaff = side === 'staff';
  /* El proveedor la lee como tabla, con columnas tituladas: orden, destino,
     entrega prevista, estado y total. */
  const esTabla = side === 'supplier' && !queue;
  /* La busqueda y los filtros del proveedor. Se guardan en el mismo sitio que
     los del comprador; cada lista tiene su clave. */
  const filtros = { ...EMPTY_BUYER_FILTERS, ...lista.buyerFilters };
  const cambiaFiltros = (cambio: Partial<BuyerOrderFilters>) =>
    dispatch(setOrdersBuyerFilters({ key: clave, filters: { ...filtros, ...cambio } }));
  const filter = queue
    ? QUEUES[queue].filter
    : {
        ...(side === 'buyer'
          ? (ESTADOS_COMPRADOR.find((e) => e.value === status)?.filter ?? {})
          : side === 'supplier'
            ? (ESTADOS_PROVEEDOR.find((e) => e.value === status)?.filter ?? {})
            : status
            ? { status }
            : {}),
        ...(isStaff ? toFilterParams(staffFilters) : {}),
        ...(esTabla
          ? {
              ...(filtros.from && { from: filtros.from }),
              ...(filtros.to && { to: filtros.to }),
              ...(filtros.department && { department: filtros.department }),
            }
          : {}),
      };

  const { data, isLoading, isError, error } = useGetOrdersQuery(
    {
      page,
      limit: PAGE_SIZE,
      sort: 'createdAt',
      sortDirection: 'desc',
      ...(Object.keys(filter).length > 0 ? { filter } : {}),
      ...(esTabla && filtros.search ? { search: filtros.search } : {}),
    },
    { skip: !hydrated || sinAprobar },
  );
  /* Cuantas hay en cada pestaña del proveedor, sin la busqueda ni los
     filtros: es el estado de su operacion, no del listado. */
  const { data: conteos } = useGetOrderSummaryQuery(undefined, {
    skip: !hydrated || sinAprobar || !esTabla,
  });
  /* Al proveedor el resumen le llega por pestaña, no por paso del comprador. */
  const conteoDe = (pestana: string) =>
    (conteos?.data as Record<string, number> | undefined)?.[pestana];
  const { data: metrics } = useGetOrderMetricsQuery(filter, {
    skip: !hydrated || !isStaff || Boolean(queue),
  });

  /* En una bandeja, la cabecera es del layout: el esqueleto es solo la lista. */
  if (!hydrated || isLoading) return <PageSkeleton variant='list' header={!queue} />;

  if (sinAprobar) {
    return (
      <>
        {!queue && <PageHeader title={copy.titulo} description={copy.descripcion} />}
        <div className='alert alert-warning'>
          {organizationStatus === 'PENDING'
            ? 'Tu empresa está pendiente de aprobación. Las órdenes de compra estarán disponibles cuando el equipo de Suminia la apruebe.'
            : 'Tu empresa no está habilitada para operar en Suminia. Para más información, escribe a soporte@suminia.io.'}
        </div>
      </>
    );
  }

  if (isError) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(
          error,
          side === 'staff'
            ? 'No se pudieron cargar los pedidos.'
            : 'No se pudieron cargar tus pedidos.',
        )}
      </div>
    );
  }

  const orders = data?.data.data ?? [];
  const meta = data?.data.meta;

  return (
    <>
      {!queue && <PageHeader title={copy.titulo} description={copy.descripcion} />}

      {!queue && (
      <div className='orders-filter'>
        {(side === 'buyer'
          ? ESTADOS_COMPRADOR
          : side === 'supplier'
            ? ESTADOS_PROVEEDOR
            : ESTADOS
        ).map((estado) => (
          <button
            type='button'
            key={estado.value}
            className={status === estado.value ? 'is-chosen' : undefined}
            onClick={() => {
              dispatch(setOrdersStatus({ key: clave, status: estado.value }));
            }}
          >
            {estado.label}
            {esTabla && estado.value && Boolean(conteoDe(estado.value)) && (
              <span className='orders-filter-count'>{conteoDe(estado.value)}</span>
            )}
          </button>
        ))}
      </div>
      )}

      {esTabla && <SupplierOrdersToolbar filtros={filtros} onChange={cambiaFiltros} />}

      {isStaff && !queue && (
        <StaffOrderFiltersPanel
          filters={staffFilters}
          metrics={metrics?.data}
          onChange={(next) => {
            dispatch(setOrdersStaffFilters({ key: clave, filters: next }));
          }}
        />
      )}

      {orders.length === 0 ? (
        <div className='orders-empty'>
          <Package size={28} />
          <p className='font-light'>
            {esTabla && (filtros.search || filtros.from || filtros.to || filtros.department)
              ? 'No hay órdenes de compra que coincidan con la búsqueda o los filtros.'
              : !queue && (status || Object.keys(filter).length > 0)
              ? side === 'staff'
                ? 'No hay pedidos con esos filtros.'
                : 'No tienes pedidos en ese estado.'
              : copy.vacio}
          </p>
          {/* Al comprador se le ofrece el catalogo; al proveedor no, que el
              pedido no depende de el. */}
          {side === 'buyer' && (
            <Link href='/catalog' className='btn btn-primary'>
              Ver productos
            </Link>
          )}
        </div>
      ) : (
        <ul className={`orders-list${esTabla ? ' is-table' : ''}`}>
          {esTabla && (
            <li className='orders-head' aria-hidden='true'>
              <span>Orden de compra</span>
              <span>Destino</span>
              <span>Entrega prevista</span>
              <span>Estado</span>
              <span>Total</span>
            </li>
          )}
          {orders.map((order, index) => (
            <Fragment key={order.id}>
              {/* Clasificados por mes y año: un encabezado cada vez que cambia
                  el mes, en hora de Colombia como lo cuenta el backend. Solo
                  para el personal de Suminia, que es quien compara meses. */}
              {isStaff &&
                (index === 0 ||
                  monthOf(orders[index - 1].createdAt) !== monthOf(order.createdAt)) && (
                  <li className='orders-month'>{monthLabel(monthOf(order.createdAt))}</li>
                )}
              <li>
                <Link href={`${copy.basePath}/${order.id}`}>
                  <div className='orders-line-main'>
                    <span className='orders-number'>{order.code}</span>
                    {/* Para el personal, las dos empresas: lo que se mira es la
                        operacion entera. Comprador y proveedor no saben nada el
                        uno del otro, de modo que a ellos se les dice que se
                        pidio, no a quien. */}
                    <span className='orders-supplier'>
                      {side === 'staff' ? (
                        <>
                          {order.supplierOrganizationName}
                          <ArrowRight size={13} className='orders-arrow' />
                          {order.buyerOrganizationName}
                        </>
                      ) : (
                        resumenDe(order)
                      )}
                    </span>
                    <small className='font-light'>
                      {formatDate(order.createdAt)} ·{' '}
                      {order.items.length}{' '}
                      {order.items.length === 1 ? 'producto' : 'productos'}
                    </small>
                    {/* La novedad del despacho parcial se le dice al comprador
                        aparte: el paso sigue siendo "En preparacion". */}
                    {side === 'buyer' && order.status === 'AWAITING_BUYER' && (
                      <span className='status-pill status-danger'>Requiere tu aprobación</span>
                    )}
                    {side === 'buyer' &&
                      order.status === 'SHIPPED' &&
                      order.estimatedDeliveryAt && (
                        <small className='font-light'>
                          Entrega estimada: {formatDeliveryDate(order.estimatedDeliveryAt)}
                        </small>
                      )}
                    {/* El despacho parcial deja dos pedidos en la lista: el
                        primero, con lo que salio, y la segunda entrega, con lo
                        que faltaba. Se marca cual es cual. */}
                    {order.backorderOf && (
                      <span className='order-hint-tag is-sm'>
                        <Package size={12} /> Segunda entrega de {order.backorderOf.code}
                      </span>
                    )}
                    {order.backorders.length > 0 && (
                      <span className='order-hint-tag is-sm'>
                        <Package size={12} /> En dos entregas · la segunda es{' '}
                        {order.backorders.map((b) => b.code).join(', ')}
                      </span>
                    )}
                    {(() => {
                      const pago = paymentSummary(order, side);
                      return (
                        pago && (
                          <span className={`status-pill ${TONE_PILL[pago.tone]}`}>
                            {pago.label}
                          </span>
                        )
                      );
                    })()}
                  </div>

                  {esTabla && (
                    <>
                      <span className='orders-cell'>
                        <small className='orders-cell-label'>Destino</small>
                        {order.delivery ? (
                          <>
                            {order.delivery.city}
                            {order.delivery.department &&
                              order.delivery.department !== order.delivery.city && (
                              <small className='font-light'>{order.delivery.department}</small>
                            )}
                          </>
                        ) : (
                          <span className='font-light'>—</span>
                        )}
                      </span>
                      <span className='orders-cell'>
                        <small className='orders-cell-label'>Entrega prevista</small>
                        {order.status === 'DELIVERED' && order.deliveredAt ? (
                          <>
                            {formatDate(order.deliveredAt)}
                            <small className='font-light'>Entregada</small>
                          </>
                        ) : (
                          (entregaPrevista(order) ?? <span className='font-light'>—</span>)
                        )}
                      </span>
                    </>
                  )}

                  <span className={`badge ${displayStatus(order, side).className}`}>
                    {displayStatus(order, side).label}
                  </span>

                  <span className='orders-total'>
                    <strong>{pesos(order.total, order.currency)}</strong>
                    {/* Lo que deja el pedido. Solo al personal interno: el
                        backend no manda la cifra a los otros dos.

                        Y solo si el pedido llego a cobrarse: en uno cancelado o
                        rechazado la comision sigue calculada en la base, pero
                        enseñarla ahi seria contar un ingreso que no existe. */}
                    {side === 'staff' &&
                      order.commissionAmount !== null &&
                      order.status !== 'CANCELLED' &&
                      order.status !== 'REJECTED' && (
                        <small className='font-light'>
                          margen {pesos(order.commissionAmount, order.currency)}
                        </small>
                      )}
                  </span>
                </Link>
              </li>
            </Fragment>
          ))}
        </ul>
      )}

      {meta && meta.totalPages > 1 && (
        <Pagination
          meta={meta}
          onChange={setPage}
          label={side === 'supplier' ? 'órdenes de compra' : 'pedidos'}
        />
      )}
    </>
  );
};

export default OrdersListScreen;
