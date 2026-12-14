'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle } from 'react-feather';
import type { Icon } from 'react-feather';

import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
} from '../api/notificationsApi';
import { CATEGORY_LABEL } from '../lib/categoryLabels';
import { PRIORITY_LABEL } from '../lib/priorityLabels';
import { timeAgo } from '../lib/relativeTime';
import type {
  AppNotification,
  NotificationCategory,
  NotificationType,
} from '../model/notification.types';

/* Lo que tiene un desenlace claro lleva su icono en lugar del punto de
   prioridad: una aprobacion se lee como tal de un vistazo, y un rechazo
   como algo por corregir. El resto sigue con el punto. */
const ICONO: Partial<Record<NotificationType, { icon: Icon; tone: string }>> = {
  DOCUMENT_APPROVED: { icon: CheckCircle, tone: 'is-success' },
  DOCUMENT_REJECTED: { icon: AlertCircle, tone: 'is-danger' },
};

/* Lo que se despliega de entrada, y cuanto suma "Ver más". El backend da
   hasta 50 por consulta. */
const STEP = 15;
const MAX = 50;

type View = 'all' | 'priority' | 'unread';

const VIEWS: { id: View; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'priority', label: 'Prioritarias' },
  { id: 'unread', label: 'No leídas' },
];

interface NotificationPanelProps {
  onSelect: (notification: AppNotification) => void;
}

/* Lo que se ve al abrir la campana.

   Arriba, cuantas criticas, de prioridad alta y sin leer hay: lo que pide
   atencion se sabe antes de leer la lista. Debajo, la lista ordenada por
   prioridad —lo critico primero— y filtrable por vista y por categoria. Cada
   aviso lleva un punto del color de su prioridad, y "Nuevo" mientras no se ha
   leido. */
export const NotificationPanel = ({ onSelect }: NotificationPanelProps) => {
  const [view, setView] = useState<View>('all');
  const [category, setCategory] = useState<NotificationCategory | null>(null);
  const [sort, setSort] = useState<'priority' | 'recent'>('priority');
  const [limit, setLimit] = useState(STEP);

  const { data, isFetching } = useGetNotificationsQuery({
    category,
    unreadOnly: view === 'unread',
    priorityOnly: view === 'priority',
    sort,
    limit,
  });
  const [markAllRead] = useMarkAllNotificationsReadMutation();

  const page = data?.data;
  const items = page?.items ?? [];
  const unread = page?.unreadCount ?? 0;

  /* Cambiar el filtro vuelve a la primera tanda. */
  const filtrar = (cambio: () => void) => {
    cambio();
    setLimit(STEP);
  };

  const vacio =
    view === 'priority'
      ? 'No hay notificaciones críticas ni de prioridad alta.'
      : view === 'unread'
        ? 'No tienes notificaciones sin leer.'
        : category
          ? `No hay notificaciones de ${CATEGORY_LABEL[category].toLowerCase()}.`
          : 'No tienes notificaciones.';

  return (
    <>
      <div className='notification-menu-head'>
        <strong>Notificaciones</strong>
        {unread > 0 && (
          <button type='button' onClick={() => void markAllRead()}>
            Marcar todas como leídas
          </button>
        )}
      </div>

      <div className='notification-panel-filters'>
        <div className='notification-counters'>
          <div className='notification-counter is-critical'>
            <span>Críticas</span>
            <strong>{page?.priorities.critical ?? 0}</strong>
          </div>
          <div className='notification-counter is-high'>
            <span>Prioridad alta</span>
            <strong>{page?.priorities.high ?? 0}</strong>
          </div>
          <div className='notification-counter'>
            <span>No leídas</span>
            <strong>{unread}</strong>
          </div>
        </div>

        <div className='notification-views' role='group' aria-label='Vista'>
          {VIEWS.map((option) => (
            <button
              key={option.id}
              type='button'
              className={`notification-tag${view === option.id ? ' is-active' : ''}`}
              aria-pressed={view === option.id}
              onClick={() => filtrar(() => setView(option.id))}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className='notification-selects'>
          <select
            className='form-control'
            aria-label='Categoría'
            value={category ?? ''}
            onChange={(event) =>
              filtrar(() => setCategory((event.target.value || null) as NotificationCategory | null))
            }
          >
            <option value=''>Todas las categorías</option>
            {(page?.categories ?? []).map((entry) => (
              <option key={entry.category} value={entry.category}>
                {CATEGORY_LABEL[entry.category]}
              </option>
            ))}
          </select>
          <select
            className='form-control'
            aria-label='Orden'
            value={sort}
            onChange={(event) => filtrar(() => setSort(event.target.value as 'priority' | 'recent'))}
          >
            <option value='priority'>Por prioridad</option>
            <option value='recent'>Más recientes</option>
          </select>
        </div>
      </div>

      {!page ? (
        <p className='notification-empty font-light'>Cargando...</p>
      ) : items.length === 0 ? (
        <p className='notification-empty font-light'>{vacio}</p>
      ) : (
        <div className='notification-list'>
          {items.map((notification) => {
            const icono = ICONO[notification.type];
            const Icono = icono?.icon;
            return (
            <button
              type='button'
              key={notification.id}
              className={`notification-item is-${notification.priority.toLowerCase()}${notification.readAt ? '' : ' is-unread'}${icono ? ' has-icon' : ''}`}
              onClick={() => onSelect(notification)}
            >
              {Icono && <Icono size={16} className={`notification-icon ${icono.tone}`} />}
              <span className='notification-meta'>
                <span className='font-light'>{CATEGORY_LABEL[notification.category]}</span>
                <span className='notification-priority'>
                  {PRIORITY_LABEL[notification.priority]}
                </span>
                {!notification.readAt && <span className='notification-new'>Nuevo</span>}
              </span>
              <span className='notification-title'>{notification.title}</span>
              {notification.body && (
                <span className='notification-body font-light'>{notification.body}</span>
              )}
              <span className='notification-time font-light'>
                {timeAgo(notification.createdAt)}
              </span>
            </button>
            );
          })}
        </div>
      )}

      {page && page.total > items.length && limit < MAX && (
        <button
          type='button'
          className='notification-menu-foot'
          disabled={isFetching}
          onClick={() => setLimit(Math.min(limit + STEP, MAX))}
        >
          {isFetching ? 'Cargando...' : 'Ver más'}
        </button>
      )}
    </>
  );
};

export default NotificationPanel;
