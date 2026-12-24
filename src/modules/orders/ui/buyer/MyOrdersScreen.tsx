'use client';

import Link from 'next/link';
import { useEffect, useState, type ComponentType } from 'react';
import {
  Archive,
  Check,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  MapPin,
  Package,
  RotateCcw,
  Search,
  Sliders,
  Truck,
  X,
} from 'react-feather';

import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDate } from '@/shared/lib/dates';
import { canOperate } from '@/shared/lib/organizationAccess';
import { PageHeader, PageSkeleton, Pagination } from '@/shared/ui';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { useGetOrderGroupsQuery, useGetOrderSummaryQuery } from '../../api/ordersApi';
import { useReorder } from '../../hooks/useReorder';
import {
  buyerStage,
  buyerTimelinePosition,
  BUYER_TIMELINE,
  displayStatus,
  formatDeliveryDate,
  paymentSummary,
  TONE_PILL,
  type BuyerStage,
} from '../../lib/orderStatus';
import type { Order, OrderGroup, OrderSummary } from '../../model/order.types';
import {
  EMPTY_BUYER_FILTERS,
  EMPTY_ORDERS_LIST,
  setOrdersBuyerFilters,
  setOrdersPage,
  setOrdersStatus,
  type BuyerOrderFilters,
} from '../../model/ordersListSlice';

/* "Mis pedidos" del comprador.

   Arriba, cuantos pedidos hay en cada paso; cada tarjeta filtra por el suyo.
   Debajo, la busqueda —por numero de pedido o por producto— y los filtros que
   usa un area de compras con muchos pedidos: fechas, sede de entrega, estado
   del pago y del pedido.

   Cada pedido se lee sin abrirlo: que se pidio, a donde va, cuando llega, si
   esta pagado y en que paso va. Es lo que se pregunta por telefono.

   La lista es de compras, no de pedidos. Un carrito con productos de varios
   proveedores sale en un pedido por envio, y el comprador lo hizo como una
   sola compra: se enseña junta, con el estado de cada envio. Una compra de un
   solo envio se ve como un pedido, que es lo que es. */

const CLAVE = 'buyer';
const PAGE_SIZE = 10;

/* Los pasos, con los mismos filtros que el resumen del backend
   (get-order-summary). Si cambian alla, cambian aqui. */
const ESTADOS: {
  value: string;
  label: string;
  filter: Record<string, string>;
  resumen?: keyof OrderSummary;
  icon?: ComponentType<{ size?: number }>;
}[] = [
  { value: '', label: 'Todos los estados', filter: {} },
  {
    value: 'preparing',
    label: 'En preparación',
    filter: { status: 'PLACED,AWAITING_BUYER,CONFIRMED' },
    resumen: 'preparing',
    icon: Package,
  },
  {
    value: 'shipped',
    label: 'Despachados',
    filter: { status: 'SHIPPED' },
    resumen: 'shipped',
    icon: Truck,
  },
  {
    value: 'delivered',
    label: 'Entregados',
    filter: { buyerClosed: 'false' },
    resumen: 'delivered',
    icon: CheckCircle,
  },
  {
    value: 'closed',
    label: 'Cerrados',
    filter: { buyerClosed: 'true' },
    resumen: 'closed',
    icon: Archive,
  },
  { value: 'cancelled', label: 'Cancelados', filter: { status: 'CANCELLED,REJECTED' } },
];

const PAGOS = [
  { value: '', label: 'Todos' },
  { value: 'PENDING', label: 'Por pagar' },
  { value: 'SUBMITTED', label: 'Pago en verificación' },
  { value: 'PAID', label: 'Pagado' },
  { value: 'REFUNDED', label: 'Pago devuelto' },
];

const pesos = (valor: number, moneda: string) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(valor);

const resumenDe = (order: Order) => {
  const [primero, ...resto] = order.items;
  if (!primero) return '';
  if (resto.length === 0) return primero.productName;
  return `${primero.productName} y ${resto.length} ${resto.length === 1 ? 'producto más' : 'productos más'}`;
};

export interface LocationFilterProps {
  id?: string;
  value: string;
  onChange: (locationId: string) => void;
}

export const MyOrdersScreen = ({
  LocationFilter,
}: {
  /* Las sedes de la empresa; las pone la pagina, son de organizations. */
  LocationFilter?: ComponentType<LocationFilterProps>;
} = {}) => {
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const organizationStatus = useAppSelector((state) => state.auth.user?.organizationStatus);
  const sinAprobar = !canOperate(organizationStatus);

  /* El paso, la pagina y los filtros viven en el store: volver de un pedido
     deja la lista como estaba. */
  const dispatch = useAppDispatch();
  const lista = useAppSelector((state) => state.ordersList[CLAVE]) ?? EMPTY_ORDERS_LIST;
  const { status, page } = lista;
  const filtros = lista.buyerFilters ?? EMPTY_BUYER_FILTERS;
  const cambia = (cambio: Partial<BuyerOrderFilters>) =>
    dispatch(setOrdersBuyerFilters({ key: CLAVE, filters: { ...filtros, ...cambio } }));
  const elegirEstado = (value: string) => dispatch(setOrdersStatus({ key: CLAVE, status: value }));

  /* El texto se escribe en local y se aplica al dejar de teclear. */
  const [texto, setTexto] = useState(filtros.search);
  const buscado = useDebouncedValue(texto.trim(), 400);
  /* Solo cuando el retraso ya alcanzo lo escrito: si no, al limpiar, el
     valor viejo que todavia sale del retraso volveria a ponerse. */
  const asentado = buscado === texto.trim();
  useEffect(() => {
    if (asentado && buscado !== filtros.search) {
      dispatch(setOrdersBuyerFilters({ key: CLAVE, filters: { ...filtros, search: buscado } }));
    }
  }, [asentado, buscado, filtros, dispatch]);

  const activos =
    (filtros.from ? 1 : 0) +
    (filtros.to ? 1 : 0) +
    (filtros.locationId ? 1 : 0) +
    (filtros.payment ? 1 : 0) +
    (status ? 1 : 0);
  const [panelAbierto, setPanelAbierto] = useState(activos > 0);

  const filter: Record<string, string> = {
    ...(ESTADOS.find((e) => e.value === status)?.filter ?? {}),
    ...(filtros.from && { from: filtros.from }),
    ...(filtros.to && { to: filtros.to }),
    ...(filtros.locationId && { deliveryLocationId: filtros.locationId }),
    ...(filtros.payment && { paymentStatus: filtros.payment }),
  };

  const { data, isLoading, isFetching, isError, error } = useGetOrderGroupsQuery(
    {
      page,
      limit: PAGE_SIZE,
      ...(filtros.search ? { search: filtros.search } : {}),
      ...(Object.keys(filter).length > 0 ? { filter } : {}),
    },
    { skip: !hydrated || sinAprobar },
  );
  const { data: summaryData } = useGetOrderSummaryQuery(undefined, {
    skip: !hydrated || sinAprobar,
  });
  const resumen = summaryData?.data;

  const titulo = 'Mis pedidos';
  const descripcion = 'Consulta, gestiona y realiza el seguimiento de tus pedidos en Suminia.';

  if (!hydrated || isLoading) return <PageSkeleton variant='list' header />;

  if (sinAprobar) {
    return (
      <>
        <PageHeader title={titulo} description={descripcion} />
        <div className='alert alert-warning'>
          {organizationStatus === 'PENDING'
            ? 'Tu empresa está pendiente de aprobación. Los pedidos estarán disponibles cuando el equipo de Suminia la apruebe.'
            : 'Tu empresa no está habilitada para operar en Suminia. Para más información, escribe a soporte@suminia.io.'}
        </div>
      </>
    );
  }

  if (isError) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(error, 'No se pudieron cargar tus pedidos.')}
      </div>
    );
  }

  const groups = (data?.data.data ?? []).filter((group) => group.orders.length > 0);
  const meta = data?.data.meta;
  const conBusqueda = Boolean(filtros.search) || activos > 0;

  const limpia = () => {
    setTexto('');
    dispatch(setOrdersBuyerFilters({ key: CLAVE, filters: EMPTY_BUYER_FILTERS }));
    elegirEstado('');
  };

  return (
    <>
      <PageHeader title={titulo} description={descripcion} />

      {/* Cuantos hay en cada paso. Pulsar una tarjeta filtra por el; pulsarla
          otra vez lo quita. */}
      <div className='buyer-orders-stats'>
        {ESTADOS.filter((e) => e.resumen).map((estado) => {
          const Icono = estado.icon!;
          const elegido = status === estado.value;
          return (
            <button
              type='button'
              key={estado.value}
              className={`buyer-orders-stat is-${estado.value}${elegido ? ' is-chosen' : ''}`}
              aria-pressed={elegido}
              onClick={() => elegirEstado(elegido ? '' : estado.value)}
            >
              <span className='buyer-orders-stat-icon'>
                <Icono size={18} />
              </span>
              <strong>{resumen ? resumen[estado.resumen!] : '–'}</strong>
              <span>{estado.label}</span>
            </button>
          );
        })}
      </div>

      <div className='buyer-orders-toolbar'>
        <div className='buyer-orders-search'>
          <Search size={16} />
          <input
            type='search'
            className='form-control'
            placeholder='Buscar por número de pedido, orden de compra o producto'
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            aria-label='Buscar pedidos'
          />
        </div>
        <button
          type='button'
          className={`buyer-orders-filters-toggle${panelAbierto ? ' is-open' : ''}`}
          onClick={() => setPanelAbierto(!panelAbierto)}
          aria-expanded={panelAbierto}
        >
          <Sliders size={15} />
          Filtros
          {activos > 0 && <span className='buyer-orders-count'>{activos}</span>}
        </button>
      </div>

      {panelAbierto && (
        <div className='buyer-orders-filters'>
          <div>
            <label className='form-label' htmlFor='pedidos-desde'>
              Desde
            </label>
            <input
              id='pedidos-desde'
              type='date'
              className='form-control'
              value={filtros.from}
              max={filtros.to || undefined}
              onChange={(event) => cambia({ from: event.target.value })}
            />
          </div>
          <div>
            <label className='form-label' htmlFor='pedidos-hasta'>
              Hasta
            </label>
            <input
              id='pedidos-hasta'
              type='date'
              className='form-control'
              value={filtros.to}
              min={filtros.from || undefined}
              onChange={(event) => cambia({ to: event.target.value })}
            />
          </div>
          {LocationFilter && (
            <div>
              <label className='form-label' htmlFor='pedidos-sede'>
                Sede de entrega
              </label>
              <LocationFilter
                id='pedidos-sede'
                value={filtros.locationId}
                onChange={(locationId) => cambia({ locationId })}
              />
            </div>
          )}
          <div>
            <label className='form-label' htmlFor='pedidos-pago'>
              Estado del pago
            </label>
            <select
              id='pedidos-pago'
              className='form-control'
              value={filtros.payment}
              onChange={(event) => cambia({ payment: event.target.value })}
            >
              {PAGOS.map((pago) => (
                <option key={pago.value} value={pago.value}>
                  {pago.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className='form-label' htmlFor='pedidos-estado'>
              Estado del pedido
            </label>
            <select
              id='pedidos-estado'
              className='form-control'
              value={status}
              onChange={(event) => elegirEstado(event.target.value)}
            >
              {ESTADOS.map((estado) => (
                <option key={estado.value} value={estado.value}>
                  {estado.label}
                </option>
              ))}
            </select>
          </div>
          {activos > 0 && (
            <button type='button' className='catalog-filter-more' onClick={limpia}>
              <X size={13} /> Limpiar filtros
            </button>
          )}
        </div>
      )}

      {groups.length === 0 ? (
        <div className='orders-empty'>
          <Package size={28} />
          <p className='font-light'>
            {conBusqueda
              ? 'No hay pedidos que coincidan con la búsqueda o los filtros.'
              : 'Todavía no has hecho ningún pedido.'}
          </p>
          {conBusqueda ? (
            <button type='button' className='btn btn-outline-secondary btn-sm' onClick={limpia}>
              Limpiar búsqueda y filtros
            </button>
          ) : (
            <Link href='/catalog' className='btn btn-primary'>
              Ver catálogo de productos
            </Link>
          )}
        </div>
      ) : (
        <ul className={`buyer-orders-list${isFetching ? ' is-fetching' : ''}`}>
          {groups.map((group) => (
            <li key={group.id}>
              {group.orders.length === 1 ? (
                <OrderCard order={group.orders[0]} />
              ) : (
                <PurchaseCard group={group} />
              )}
            </li>
          ))}
        </ul>
      )}

      {meta && meta.totalPages > 1 && (
        <Pagination
          meta={meta}
          onChange={(next) => dispatch(setOrdersPage({ key: CLAVE, page: next }))}
          label='pedidos'
        />
      )}
    </>
  );
};

/* La entrega, en una frase: cuando llego, cuando se espera o que falta para
   saberlo. */
const entregaDe = (order: Order, etapa: BuyerStage): { titulo: string; valor: string } => {
  if (etapa === 'delivered') {
    return { titulo: 'Entregado', valor: formatDate(order.deliveredAt) ?? 'Entregado' };
  }
  if (etapa === 'shipped') {
    return {
      titulo: 'Entrega estimada',
      valor: order.estimatedDeliveryAt
        ? formatDeliveryDate(order.estimatedDeliveryAt)
        : 'Sin fecha estimada',
    };
  }
  if (etapa === 'cancelled' || etapa === 'rejected') {
    return { titulo: 'Entrega', valor: 'No aplica' };
  }
  if (etapa === 'awaitingPayment') {
    return { titulo: 'Entrega estimada', valor: 'Se informa al confirmar el pago' };
  }
  return { titulo: 'Entrega estimada', valor: 'Se informa al despachar' };
};

/* Los pasos del pedido, en pequeño: un punto por paso unido por una linea.
   Los usan la tarjeta del pedido y cada envio de una compra. */
const Pasos = ({ order }: { order: Order }) => {
  const actual = buyerTimelinePosition(order);
  return (
    <ol className='buyer-order-steps' aria-label='Avance del pedido'>
      {BUYER_TIMELINE.map(({ stage, label }, indice) => {
        const hecho = indice <= actual;
        return (
          <li
            key={stage}
            className={`${hecho ? 'is-done' : ''}${indice === actual ? ' is-current' : ''}`}
          >
            <span className='buyer-order-step-dot'>{hecho && <Check size={10} />}</span>
            <span>{label}</span>
          </li>
        );
      })}
    </ol>
  );
};

/* Toda la tarjeta abre el pedido: el enlace "Ver pedido" la cubre entera por
   debajo, y "Volver a comprar" queda por encima. Un boton dentro de un enlace
   no es valido y el navegador no sabria cual de los dos pulsar. */
const OrderCard = ({ order }: { order: Order }) => {
  const { volverAComprar, isLoading: comprando } = useReorder();
  const etapa = buyerStage(order);
  const estado = displayStatus(order, 'buyer');
  const pago = paymentSummary(order, 'buyer');
  const entrega = entregaDe(order, etapa);
  const unidades = order.items.reduce((suma, item) => suma + item.quantity, 0);
  const caido = etapa === 'cancelled' || etapa === 'rejected';
  const destino = order.delivery
    ? `${order.delivery.name} · ${order.delivery.city}`
    : null;

  return (
    <article className='buyer-order-card'>
      <div className='buyer-order-head'>
        <OrderTag icon={Package} kind='Pedido' code={order.code} />
        <span className='font-light'>{formatDate(order.createdAt)}</span>
        {order.group?.buyerReference && (
          <span className='font-light'>OC interna {order.group.buyerReference}</span>
        )}
        <span className={`badge ${estado.className}`}>{estado.label}</span>
      </div>

      <div className='buyer-order-body'>
        <span className='buyer-order-thumb'>
          <Package size={20} />
        </span>
        <div className='buyer-order-what'>
          <strong>{resumenDe(order)}</strong>
          <span className='font-light'>
            {order.items.length} {order.items.length === 1 ? 'referencia' : 'referencias'} ·{' '}
            {unidades} {unidades === 1 ? 'unidad' : 'unidades'}
          </span>
          <div className='buyer-order-tags'>
            {pago && <span className={`status-pill ${TONE_PILL[pago.tone]}`}>{pago.label}</span>}
            {order.status === 'AWAITING_BUYER' && (
              <span className='status-pill status-danger'>Requiere tu aprobación</span>
            )}
            {order.backorderOf && (
              <span className='status-pill status-muted'>
                Segunda entrega de {order.backorderOf.code}
              </span>
            )}
            {order.backorders.length > 0 && (
              <span className='status-pill status-muted'>
                Segunda entrega: {order.backorders.map((b) => b.code).join(', ')}
              </span>
            )}
          </div>
        </div>
        <div className='buyer-order-total'>
          <strong>{pesos(order.total, order.currency)}</strong>
          <small className='font-light'>IVA y envío incluidos</small>
        </div>
      </div>

      <div className='buyer-order-foot'>
        <dl className='buyer-order-facts'>
          {destino && (
            <div>
              <dt>
                <MapPin size={13} /> Destino
              </dt>
              <dd>{destino}</dd>
            </div>
          )}
          <div>
            <dt>
              <Clock size={13} /> {entrega.titulo}
            </dt>
            <dd>{entrega.valor}</dd>
          </div>
        </dl>

        {/* Los cuatro pasos. Un pedido cancelado no los dibuja: no va a
            avanzar. */}
        {!caido && <Pasos order={order} />}

        <div className='buyer-order-actions'>
          <button
            type='button'
            className='buyer-order-again'
            disabled={comprando}
            onClick={() => volverAComprar(order.id)}
          >
            <RotateCcw size={14} /> Volver a comprar
          </button>
          <Link href={`/buyer/orders/${order.id}`} className='buyer-order-open'>
            Ver pedido <ChevronRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
};

/* Una compra con varios envios. No se abre entera —no hay una ficha de la
   compra—: cada envio es una fila que, al pulsarla, despliega sus pasos y el
   enlace a su ficha. Arriba, cuantos van entregados, con un tramo de la barra
   por envio en el color de su paso. */
const PurchaseCard = ({ group }: { group: OrderGroup }) => {
  const { volverAComprar, isLoading: comprando } = useReorder();
  const [abierto, setAbierto] = useState<string | null>(null);
  const envios = group.orders;
  const vivos = envios.filter((o) => o.status !== 'CANCELLED' && o.status !== 'REJECTED');
  const entregados = vivos.filter((o) => o.status === 'DELIVERED').length;
  const total = vivos.reduce((suma, o) => suma + o.total, 0);
  const moneda = envios[0].currency;
  const primero = envios[0].delivery;
  const destino = primero ? `${primero.name} · ${primero.city}` : null;

  return (
    <article className='buyer-order-card buyer-purchase-card'>
      <div className='buyer-order-head'>
        <OrderTag icon={Layers} kind='Compra' code={group.code} />
        <span className='font-light'>{formatDate(group.createdAt)}</span>
        {group.buyerReference && (
          <span className='font-light'>OC interna {group.buyerReference}</span>
        )}
        <span className='buyer-purchase-count'>{envios.length} envíos</span>
      </div>

      <div className='buyer-purchase-progress'>
        <ol className='buyer-purchase-bar' aria-hidden='true'>
          {envios.map((o) => (
            <li key={o.id} className={`is-${buyerStage(o)}`} />
          ))}
        </ol>
        <span>
          {vivos.length === 0
            ? 'Todos los envíos fueron cancelados'
            : `${entregados} de ${vivos.length} ${vivos.length === 1 ? 'envío entregado' : 'envíos entregados'}`}
        </span>
      </div>

      <ul className='buyer-purchase-shipments'>
        {envios.map((order, indice) => {
          const etapa = buyerStage(order);
          const estado = displayStatus(order, 'buyer');
          const pago = paymentSummary(order, 'buyer');
          const entrega = entregaDe(order, etapa);
          const desplegado = abierto === order.id;
          const caido = etapa === 'cancelled' || etapa === 'rejected';
          return (
            <li
              key={order.id}
              className={`buyer-purchase-shipment${desplegado ? ' is-open' : ''}`}
            >
              {/* Dentro de un boton solo cabe contenido en linea: por eso
                  todo son span, con su disposicion en el CSS. */}
              <button
                type='button'
                className='buyer-purchase-toggle'
                aria-expanded={desplegado}
                onClick={() => setAbierto(desplegado ? null : order.id)}
              >
                <span className={`buyer-purchase-dot is-${etapa}`} />
                <span className='buyer-purchase-what'>
                  <OrderTag
                    icon={Truck}
                    kind={`Envío ${indice + 1}`}
                    code={order.code}
                    small
                  />
                  <strong>{resumenDe(order)}</strong>
                  <span className='font-light'>
                    {entrega.titulo}: {entrega.valor}
                  </span>
                  {(pago || order.status === 'AWAITING_BUYER' || order.backorderOf) && (
                    <span className='buyer-order-tags'>
                      {pago && (
                        <span className={`status-pill ${TONE_PILL[pago.tone]}`}>{pago.label}</span>
                      )}
                      {order.status === 'AWAITING_BUYER' && (
                        <span className='status-pill status-danger'>Requiere tu aprobación</span>
                      )}
                      {order.backorderOf && (
                        <span className='status-pill status-muted'>
                          Segunda entrega de {order.backorderOf.code}
                        </span>
                      )}
                    </span>
                  )}
                </span>
                <span className={`badge ${estado.className}`}>{estado.label}</span>
                <strong className='buyer-purchase-amount'>
                  {pesos(order.total, order.currency)}
                </strong>
                <ChevronDown size={16} className='buyer-purchase-chevron' />
              </button>

              {desplegado && (
                <div className='buyer-purchase-detail'>
                  {caido ? (
                    <p className='font-light mb-0'>
                      Este envío fue {etapa === 'rejected' ? 'rechazado' : 'cancelado'}.
                    </p>
                  ) : (
                    <Pasos order={order} />
                  )}
                  <Link href={`/buyer/orders/${order.id}`} className='buyer-purchase-details'>
                    Detalles del envío <ChevronRight size={15} />
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className='buyer-order-foot buyer-purchase-foot'>
        <dl className='buyer-order-facts'>
          {destino && (
            <div>
              <dt>
                <MapPin size={13} /> Destino
              </dt>
              <dd>{destino}</dd>
            </div>
          )}
          <div>
            <dt>Total de la compra</dt>
            <dd>
              {pesos(total, moneda)} <small className='font-light'>IVA y envío incluidos</small>
            </dd>
          </div>
        </dl>
        <div className='buyer-order-actions'>
          <button
            type='button'
            className='buyer-order-again'
            disabled={comprando}
            onClick={() => volverAComprar(envios.map((o) => o.id))}
          >
            <RotateCcw size={14} /> Volver a comprar
          </button>
        </div>
      </div>
    </article>
  );
};

export default MyOrdersScreen;

/* El número es lo que el comprador busca, copia y cita al reportar una
   novedad: se pinta como una etiqueta de dos tramos —qué es y cuál es— para
   que se distinga de la fecha y del resto del encabezado. */
function OrderTag({
  icon: Icon,
  kind,
  code,
  small = false,
}: {
  icon: ComponentType<{ size?: number }>;
  kind: string;
  code: string;
  small?: boolean;
}) {
  return (
    <span className={`order-tag${small ? ' is-small' : ''}`}>
      <span className='order-tag-kind'>
        <Icon size={small ? 12 : 14} />
        {kind}
      </span>
      <span className='order-tag-code'>{code}</span>
    </span>
  );
}
