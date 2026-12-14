/* Contrato con el backend para los avisos de la campana. */

export type NotificationType =
  | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_APPROVED'
  | 'DOCUMENT_REJECTED'
  /* Lo que le pasa a un pedido, a su pago y a la plata que transfiere Suminia. */
  | 'ORDER_UPDATE'
  | 'PAYMENT_UPDATE'
  | 'PAYOUT_UPDATE'
  /* Una empresa envio su registro a validacion; un proveedor, productos a
     revision. */
  | 'VALIDATION_REQUESTED'
  | 'PRODUCT_SUBMITTED';

/* Que tan pronto hay que atenderlo, de la critica a la baja. */
export type NotificationPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

/* De que trata el aviso: es la etiqueta por la que se filtra. */
export type NotificationCategory =
  'ORDERS' | 'PAYMENTS' | 'CLAIMS' | 'DOCUMENTS' | 'CATALOG' | 'ORGANIZATIONS';

export interface CategoryCount {
  category: NotificationCategory;
  total: number;
  unread: number;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  body: string | null;
  /* Ruta del frontend a la que lleva al pulsarla. */
  href: string | null;
  /* Cuantos eventos suma un aviso agrupado: "12 productos enviados a
     revision" es uno solo. */
  count: number;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: AppNotification[];
  /* Las que cumplen el filtro pedido, para paginar. */
  total: number;
  /* Solo las categorias en las que hay avisos, ya en el orden de las
     etiquetas. */
  categories: CategoryCount[];
  /* Las no leidas de todas, no solo de las que vienen. */
  unreadCount: number;
  /* Las que llegaron desde que abrio la campana: el numero que lleva encima.
     Abrirla lo pone en cero; cada aviso sigue resaltado hasta pulsarlo. */
  unseenCount: number;
  /* Las no leidas criticas y de prioridad alta, de todas. */
  priorities: { critical: number; high: number };
}

export interface NotificationFilter {
  category?: NotificationCategory | null;
  unreadOnly?: boolean;
  /* Solo las criticas y las de prioridad alta. */
  priorityOnly?: boolean;
  /* Por prioridad, o solo por fecha. */
  sort?: 'priority' | 'recent';
  page?: number;
  limit?: number;
}
