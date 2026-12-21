'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Search, Sliders } from 'react-feather';

import { formatDate, formatMoment } from '@/shared/lib/dates';
import { PageHeader, Panel, SkeletonRows } from '@/shared/ui';

import { useGetActivityQuery } from '../api/insightsApi';
import type { ActivityCategory, ActivityItem } from '../model/insights.types';

/* El historial de actividad: que ha sucedido en la plataforma y quien realizo
   cada accion.

   Junta en una sola linea de tiempo lo que cada seccion ya registra —los
   pasos de los pedidos, las decisiones sobre las empresas, la revision de
   documentos y productos, los cambios financieros—, agrupado por dia y de lo
   mas reciente a lo mas antiguo. Cada fila lleva a donde paso. */

const CATEGORIAS: { value: ActivityCategory | ''; label: string }[] = [
  { value: '', label: 'Todo' },
  { value: 'orders', label: 'Pedidos' },
  { value: 'companies', label: 'Empresas' },
  { value: 'documents', label: 'Documentos' },
  { value: 'products', label: 'Productos' },
  { value: 'finance', label: 'Finanzas' },
];

const ETIQUETA: Record<ActivityCategory, string> = {
  orders: 'Pedido',
  companies: 'Empresa',
  documents: 'Documento',
  products: 'Producto',
  finance: 'Finanzas',
};

/* "superuser · Suminia", "Andrés Gómez · Comprador" o solo el lado si nadie
   firma: el sistema, o la empresa que se registro. */
const quien = (item: ActivityItem) =>
  item.actor ? `${item.actor} · ${item.actorSide}` : item.actorSide;

/* Las filas por dia, en el orden en que llegan. */
const porDia = (items: ActivityItem[]) => {
  const dias: { dia: string; items: ActivityItem[] }[] = [];
  for (const item of items) {
    const dia = formatDate(item.at) ?? '';
    const ultimo = dias.at(-1);
    if (ultimo?.dia === dia) ultimo.items.push(item);
    else dias.push({ dia, items: [item] });
  }
  return dias;
};

export const ActivityScreen = () => {
  const [categoria, setCategoria] = useState<ActivityCategory | ''>('');
  const [texto, setTexto] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [before, setBefore] = useState<string | undefined>();
  const [panelAbierto, setPanelAbierto] = useState(false);

  /* La busqueda espera a que se deje de escribir: una consulta por tecla
     recorre todas las fuentes cada vez. */
  useEffect(() => {
    const espera = setTimeout(() => {
      setBusqueda(texto.trim());
      setBefore(undefined);
    }, 350);
    return () => clearTimeout(espera);
  }, [texto]);

  const { data, isLoading, isFetching, isError } = useGetActivityQuery({
    category: categoria || undefined,
    from: desde || undefined,
    to: hasta || undefined,
    search: busqueda || undefined,
    before,
  });

  /* Un filtro nuevo empieza otra vez por lo mas reciente. */
  const filtra = (cambio: () => void) => {
    cambio();
    setBefore(undefined);
  };

  const items = data?.data.items ?? [];
  const siguiente = data?.data.nextBefore ?? null;
  const fechas = Number(Boolean(desde)) + Number(Boolean(hasta));

  return (
    <>
      <PageHeader
        title='Historial de actividad'
        description='Qué ha sucedido en la plataforma y quién realizó cada acción.'
      />

      <div className='buyer-orders-toolbar'>
        <div className='buyer-orders-search'>
          <Search size={16} />
          <input
            type='search'
            className='form-control'
            placeholder='Buscar por persona, empresa, pedido o producto'
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            aria-label='Buscar en el historial'
          />
        </div>
        <button
          type='button'
          className={`buyer-orders-filters-toggle${panelAbierto ? ' is-open' : ''}`}
          onClick={() => setPanelAbierto(!panelAbierto)}
          aria-expanded={panelAbierto}
        >
          <Sliders size={15} />
          Fechas
          {fechas > 0 && <span className='buyer-orders-count'>{fechas}</span>}
        </button>
      </div>

      {panelAbierto && (
        <div className='buyer-orders-filters'>
          <div>
            <label className='form-label' htmlFor='actividad-desde'>
              Desde
            </label>
            <input
              id='actividad-desde'
              type='date'
              className='form-control'
              value={desde}
              max={hasta || undefined}
              onChange={(event) => filtra(() => setDesde(event.target.value))}
            />
          </div>
          <div>
            <label className='form-label' htmlFor='actividad-hasta'>
              Hasta
            </label>
            <input
              id='actividad-hasta'
              type='date'
              className='form-control'
              value={hasta}
              min={desde || undefined}
              onChange={(event) => filtra(() => setHasta(event.target.value))}
            />
          </div>
        </div>
      )}

      <div className='orders-filter'>
        {CATEGORIAS.map((c) => (
          <button
            type='button'
            key={c.value}
            className={categoria === c.value ? 'is-chosen' : undefined}
            onClick={() => filtra(() => setCategoria(c.value))}
          >
            {c.label}
          </button>
        ))}
      </div>

      <Panel>
        {isLoading || (isFetching && !before) ? (
          <SkeletonRows rows={8} />
        ) : isError ? (
          <div className='alert alert-danger mb-0'>
            No fue posible consultar el historial. Recarga la página.
          </div>
        ) : items.length === 0 ? (
          <p className='orders-empty font-light mb-0'>No hay actividad con estos filtros.</p>
        ) : (
          <>
            {porDia(items).map(({ dia, items: delDia }) => (
              <div className='activity-day' key={dia}>
                <h4>{dia}</h4>
                <ol className='order-history'>
                  {delDia.map((item) => (
                    <li key={item.id}>
                      <span className='order-history-dot' />
                      <div className='activity-row'>
                        <div>
                          <span className='activity-category'>{ETIQUETA[item.category]}</span>
                          <strong>{item.action}</strong>
                          <small className='font-light'>
                            {item.href ? <Link href={item.href}>{item.subject}</Link> : item.subject}
                            {' · '}
                            {quien(item)}
                          </small>
                        </div>
                        <time className='font-light' dateTime={item.at}>
                          {formatMoment(item.at)?.hora}
                        </time>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            {siguiente && (
              <div className='activity-more'>
                <button
                  type='button'
                  className='btn btn-outline-secondary btn-sm'
                  disabled={isFetching}
                  onClick={() => setBefore(siguiente)}
                >
                  {isFetching ? 'Cargando...' : 'Ver actividad anterior'}
                </button>
              </div>
            )}
          </>
        )}
      </Panel>
    </>
  );
};

export default ActivityScreen;
