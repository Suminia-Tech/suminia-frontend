import type { NotificationCategory } from '../model/notification.types';

/* El nombre de cada etiqueta, como lo lee quien opera. */
export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  ORDERS: 'Pedidos',
  PAYMENTS: 'Pagos y finanzas',
  CLAIMS: 'Reclamos',
  DOCUMENTS: 'Documentos',
  CATALOG: 'Catálogo',
  ORGANIZATIONS: 'Empresas',
};

/* Todas, en el orden de las etiquetas: el de la operacion, de lo que mas
   llega a lo que menos. */
export const CATEGORIES = Object.keys(CATEGORY_LABEL) as NotificationCategory[];
