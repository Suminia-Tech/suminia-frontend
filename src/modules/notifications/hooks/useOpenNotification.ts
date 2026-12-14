'use client';

import { useRouter } from 'next/navigation';

import { useMarkNotificationReadMutation } from '../api/notificationsApi';
import type { AppNotification } from '../model/notification.types';

/* Pulsar un aviso: queda leido y lleva a donde se resuelve. Lo comparten la
   campana y la pagina de notificaciones. */
export const useOpenNotification = () => {
  const router = useRouter();
  const [markRead] = useMarkNotificationReadMutation();

  return (notification: AppNotification) => {
    if (!notification.readAt) markRead(notification.id);
    if (!notification.href) return;
    /* A un ancla de la misma pagina se va cambiando el ancla: la navegacion de
       Next no dispara `hashchange`, y la pantalla no se enteraria de que debe
       abrir otra pestaña. */
    const destino = new URL(notification.href, window.location.origin);
    if (destino.pathname === window.location.pathname && destino.hash) {
      window.location.assign(destino.hash);
      return;
    }
    router.push(notification.href);
  };
};
