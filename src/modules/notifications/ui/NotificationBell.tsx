'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell } from 'react-feather';

import { useMounted } from '@/shared/hooks/useMounted';
import { useAppSelector } from '@/store/hooks';

import {
  useGetNotificationsQuery,
  useMarkNotificationsSeenMutation,
} from '../api/notificationsApi';
import { useNotificationStream } from '../hooks/useNotificationStream';
import { useOpenNotification } from '../hooks/useOpenNotification';
import type { AppNotification } from '../model/notification.types';
import { NotificationPanel } from './NotificationPanel';

/* Los avisos llegan en tiempo real por useNotificationStream. Esto es la red
   de seguridad por si la conexion se cae sin que el navegador se entere: una
   consulta cada dos minutos con la pestaña a la vista, y al volver a ella. */
const POLLING_MS = 120_000;

interface NotificationBellProps {
  /* "panel" va en la barra superior de las areas de trabajo; "store", en la
     cabecera de la tienda, junto al carrito del comprador. */
  variant: 'panel' | 'store';
}

/* La campana de arriba a la derecha: cuantos avisos nuevos hay y, al abrirla,
   el panel con los contadores, los filtros y la lista. Pulsar un aviso lo
   marca leido y lleva a donde se resuelve.

   Es un panel propio y no un Dropdown de reactstrap: lleva listas
   desplegables de filtro, y el Dropdown se queda con las flechas del teclado
   para moverse entre sus opciones. Se cierra con un clic fuera o Escape. */
export const NotificationBell = ({ variant }: NotificationBellProps) => {
  /* La sesion se lee del store y no de useAuth: un modulo no importa otro. */
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement & HTMLLIElement>(null);
  /* `hydrated` solo no basta: en la tienda la campana puede pintarse por
     primera vez despues de que AuthInitializer ya lo encendio, y el servidor
     la habia pintado vacia —React tiraba la cabecera y la volvia a pintar—.
     Con useMounted las dos partes arrancan sin campana. Ver useMounted. */
  const mounted = useMounted();
  const skip = !mounted || !hydrated || !isAuthenticated;
  /* El numero de la campana. */
  const { data } = useGetNotificationsQuery(
    {},
    {
      skip,
      pollingInterval: POLLING_MS,
      skipPollingIfUnfocused: true,
      refetchOnFocus: true,
    },
  );
  const [markSeen] = useMarkNotificationsSeenMutation();
  useNotificationStream(!skip);
  const openNotification = useOpenNotification();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (skip) return null;

  /* El numero de la campana son las que no ha visto: abrirla lo pone en
     cero, como en cualquier red social. Las no leidas siguen resaltadas. */
  const unseen = data?.data.unseenCount ?? 0;

  const toggle = () => {
    if (!open && unseen > 0) markSeen();
    setOpen(!open);
  };

  const select = (notification: AppNotification) => {
    setOpen(false);
    openNotification(notification);
  };

  const Tag = variant === 'store' ? 'li' : 'div';

  return (
    <Tag ref={wrapper} className={`notification-bell is-${variant}`}>
      <button
        type='button'
        className={
          variant === 'store' ? 'btn btn-solid-default btn-spacing' : 'notification-bell-toggle'
        }
        aria-label={unseen === 0 ? 'Notificaciones' : `Notificaciones, ${unseen} nuevas`}
        aria-expanded={open}
        aria-haspopup='dialog'
        onClick={toggle}
      >
        <Bell size={variant === 'store' ? undefined : 19} />
      </button>
      {/* Fuera del boton: `.btn` recorta con `overflow: hidden`, como en el
          carrito. */}
      {unseen > 0 && (
        <span className='notification-badge' aria-hidden='true'>
          {unseen > 99 ? '99+' : unseen}
        </span>
      )}

      {open && (
        <div className='notification-menu notification-popover' role='dialog' aria-label='Notificaciones'>
          <NotificationPanel onSelect={select} />
        </div>
      )}
    </Tag>
  );
};

export default NotificationBell;
