import type {
  ClaimReason,
  Order,
  OrderEventType,
  OrderNoteCategory,
  OrderStatus,
  PaymentMethod,
  SupplierIssue,
} from '../model/order.types';

/* Como se cuenta el estado de un pedido, y que puede hacer cada lado.

   Las mismas reglas que valida el backend, repetidas aqui para no ofrecer
   botones que van a responder 422. Quien decide es el servidor: esto solo evita
   que el error ocurra. */

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: 'Pedido hecho',
  CONFIRMED: 'Confirmado',
  SHIPPED: 'Despachado',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
  REJECTED: 'Rechazado',
  AWAITING_BUYER: 'Disponibilidad parcial',
};

/* Como se llama cada estado para el proveedor: los pasos de su orden de
   compra. "Por confirmar" es lo que tiene que hacer, no lo que hizo otro; y
   confirmada, para el, es que ya la esta preparando. En femenino, porque
   concuerdan con "orden": una orden despachada, no despachado. */
export const ORDER_STATUS_LABEL_SUPPLIER: Record<OrderStatus, string> = {
  PLACED: 'Por confirmar',
  CONFIRMED: 'En preparación',
  SHIPPED: 'Despachada',
  DELIVERED: 'Entregada',
  CANCELLED: 'Cancelada',
  /* No es una devolucion del comprador —esa es una novedad—: es la orden que
     el proveedor no pudo atender. */
  REJECTED: 'No atendida',
  AWAITING_BUYER: 'Novedad reportada',
};

/* La novedad del proveedor, de la lista fija. */
export const SUPPLIER_ISSUE_LABEL: Record<SupplierIssue, string> = {
  OUT_OF_STOCK: 'Producto agotado',
  PARTIAL_AVAILABILITY: 'Disponibilidad parcial',
  PRICE_DIFFERENCE: 'Diferencia de precio',
  INSUFFICIENT_CREDIT: 'Cupo de crédito insuficiente',
  OVERDUE_BALANCE: 'Cartera vencida',
  DELIVERY_PROBLEM: 'Problema de despacho o entrega',
  SHORT_EXPIRY: 'Producto próximo a vencer',
  OTHER: 'Otro motivo',
};

/* El orden en que se ofrecen. */
export const SUPPLIER_ISSUES: SupplierIssue[] = [
  'OUT_OF_STOCK',
  'PARTIAL_AVAILABILITY',
  'PRICE_DIFFERENCE',
  'INSUFFICIENT_CREDIT',
  'OVERDUE_BALANCE',
  'DELIVERY_PROBLEM',
  'SHORT_EXPIRY',
  'OTHER',
];

/* Lo que significa para quien lo mira, que es distinto de como se llama. */
export const ORDER_STATUS_HINT: Record<OrderStatus, string> = {
  PLACED: 'Esperando que el proveedor lo confirme.',
  CONFIRMED: 'El proveedor lo aceptó.',
  SHIPPED: 'Va en camino.',
  DELIVERED: 'Recibido.',
  CANCELLED: 'Se canceló.',
  REJECTED: 'El proveedor no pudo atenderlo.',
  AWAITING_BUYER: 'El proveedor no tiene todo lo que pediste. Revisa su propuesta y decide.',
};

/* Lo mismo dicho al proveedor: en segunda persona, porque es el quien
   confirma y despacha, y con Suminia al otro lado —nunca el comprador—. */
export const ORDER_STATUS_HINT_SUPPLIER: Partial<Record<OrderStatus, string>> = {
  PLACED: 'Nueva orden de compra de Suminia. Confírmala o reporta una novedad.',
  CONFIRMED: 'Confirmaste la orden. Prepárala y despáchala con remisión; la factura va a nombre de Suminia.',
  DELIVERED: 'Entregada.',
  REJECTED: 'No pudiste atender esta orden.',
  AWAITING_BUYER: 'Enviaste tu disponibilidad. Esperando la respuesta de Suminia.',
};

/* Las mismas clases de color que las empresas, para que un pedido y una empresa
   no hablen dos idiomas distintos. Amarillo lo que espera, azul lo que avanza,
   verde lo que llego, gris y rojo lo que no salio. */
export const ORDER_STATUS_CLASS: Record<OrderStatus, string> = {
  PLACED: 'bg-warning',
  CONFIRMED: 'bg-primary',
  SHIPPED: 'bg-info',
  DELIVERED: 'bg-success',
  CANCELLED: 'bg-secondary',
  REJECTED: 'bg-danger',
  AWAITING_BUYER: 'bg-warning',
};

export const ORDER_IS_OPEN = (status: OrderStatus): boolean =>
  !['DELIVERED', 'CANCELLED', 'REJECTED'].includes(status);

/* El comprador puede cancelar mientras el proveedor no haya despachado: antes
   de que confirme, cuando le proponen un despacho parcial y no le sirve, y
   mientras la orden esta en preparacion. */
export const buyerCanCancel = (status: OrderStatus): boolean =>
  status === 'PLACED' || status === 'AWAITING_BUYER' || status === 'CONFIRMED';

/** Y responder a la propuesta de despacho parcial. */
export const buyerCanAnswerAvailability = (status: OrderStatus): boolean =>
  status === 'AWAITING_BUYER';

/** Y dar por recibido lo que ya salio. */
export const buyerCanConfirmDelivery = (status: OrderStatus): boolean =>
  status === 'SHIPPED';

/** El proveedor decide sobre lo que todavia no ha mirado. */
export const supplierCanDecide = (status: OrderStatus): boolean =>
  status === 'PLACED';

/** Despacha lo que ya acepto. */
export const supplierCanShip = (status: OrderStatus): boolean =>
  status === 'CONFIRMED';

/* Y puede echarse atras de lo confirmado mientras no haya salido. Con motivo:
   el comprador conto con esa mercancia. */
export const supplierCanCancel = (status: OrderStatus): boolean =>
  status === 'CONFIRMED';

/* Tambien puede darlo por entregado: a veces tiene la firma del transportador
   antes de que el comprador entre a confirmarlo. */
export const supplierCanConfirmDelivery = (status: OrderStatus): boolean =>
  status === 'SHIPPED';

/* El recorrido que se dibuja en la ficha. Los estados que matan el pedido no
   entran: no son un paso mas, son el final. */
/* Esperar la respuesta del comprador no es un paso del recorrido: el pedido
   sigue sin confirmar. Se dibuja donde estaba. */
export const TIMELINE_POSITION: Partial<Record<OrderStatus, OrderStatus>> = {
  AWAITING_BUYER: 'PLACED',
};

export const ORDER_TIMELINE: OrderStatus[] = [
  'PLACED',
  'CONFIRMED',
  'SHIPPED',
  'DELIVERED',
];

/* ------------------------------------------------------------------------
   El dinero del pedido

   Por transferencia: se paga apenas se hace el pedido, y el proveedor no lo
   ve hasta que Suminia verifica el pago; si despues no lo puede atender,
   Suminia devuelve la plata. A credito: el proveedor lo ve de una vez, lo
   despacha y se paga despues de la entrega. Las mismas reglas que el backend.
   ------------------------------------------------------------------------ */

type MoneyView = Pick<
  Order,
  'status' | 'paymentStatus' | 'paymentMethod' | 'invoice' | 'paymentDueAt' | 'refundAmount' | 'refund'
> & { payout?: Order['payout'] };

const MUERTO: OrderStatus[] = ['CANCELLED', 'REJECTED'];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  TRANSFER: 'Transferencia',
  CREDIT: 'Crédito',
};

/* Lo que se dice del pago en una fila de la lista y en la ficha. Null cuando
   no hay nada que decir: un pedido que todavia no confirma el proveedor no
   tiene pago pendiente, y uno muerto sin pagar tampoco. */
export const paymentSummary = (
  order: MoneyView,
  side: 'buyer' | 'supplier' | 'staff',
): { label: string; tone: 'success' | 'neutral' | 'danger' | 'muted' } | null => {
  /* Al proveedor solo le concierne lo que Suminia le paga a el: el pago de la
     IPS a Suminia es otro negocio. "Pagado" es su liquidacion pagada. */
  if (side === 'supplier') {
    return order.payout?.status === 'PAID' ? { label: 'Pagado', tone: 'success' } : null;
  }
  if (order.paymentStatus === 'REFUNDED') return { label: 'Pago devuelto', tone: 'muted' };
  if (needsRefund(order)) {
    return { label: side === 'buyer' ? 'Reembolso en proceso' : 'Reembolso pendiente', tone: 'danger' };
  }
  if (MUERTO.includes(order.status)) return null;
  if (order.paymentStatus === 'PAID') return { label: 'Pagado', tone: 'success' };
  if (order.paymentStatus === 'SUBMITTED') {
    return { label: 'Pago en verificación', tone: 'neutral' };
  }
  if (order.paymentMethod === 'CREDIT') {
    const vencido =
      order.paymentDueAt !== null && new Date(order.paymentDueAt) < new Date();
    return vencido
      ? { label: 'Crédito vencido', tone: 'danger' }
      : { label: 'A crédito', tone: 'muted' };
  }
  if (order.status === 'PLACED' || order.status === 'CONFIRMED') {
    return { label: side === 'buyer' ? 'Por pagar' : 'Esperando el pago', tone: 'neutral' };
  }
  return null;
};

export const TONE_PILL: Record<'success' | 'neutral' | 'danger' | 'muted', string> = {
  success: 'status-success',
  neutral: 'status-neutral',
  danger: 'status-danger',
  muted: 'status-muted',
};

/** El comprador puede subir su comprobante. */
export const buyerCanPay = (order: MoneyView): boolean => {
  if (MUERTO.includes(order.status) || order.paymentStatus !== 'PENDING') return false;
  /* CONFIRMED por transferencia queda por los pedidos de antes del cambio,
     que se pagaban al confirmar. */
  return order.paymentMethod === 'TRANSFER'
    ? order.status === 'PLACED' || order.status === 'CONFIRMED'
    : ['CONFIRMED', 'SHIPPED', 'DELIVERED'].includes(order.status);
};

/** Por transferencia, el proveedor espera el pago verificado para despachar. */
export const supplierWaitsPayment = (order: MoneyView): boolean =>
  order.status === 'CONFIRMED' &&
  order.paymentMethod === 'TRANSFER' &&
  order.paymentStatus !== 'PAID';

/** La factura se adjunta desde la confirmacion; una vez, y se puede corregir. */
export const supplierCanInvoice = (order: MoneyView): boolean =>
  ['CONFIRMED', 'SHIPPED', 'DELIVERED'].includes(order.status);

/* Hay que devolverle plata al comprador: el pedido pagado se cayo entero, o
   el proveedor solo atendio una parte. */
export const needsRefund = (order: Pick<Order, 'status' | 'paymentStatus' | 'refundAmount' | 'refund'>): boolean =>
  order.paymentStatus === 'PAID' &&
  !order.refund &&
  (order.refundAmount !== null ? order.refundAmount > 0 : MUERTO.includes(order.status));

/** Cuanto se devuelve. */
export const refundDue = (order: Pick<Order, 'status' | 'total' | 'refundAmount'>): number =>
  order.refundAmount ?? (MUERTO.includes(order.status) ? order.total : 0);

/* Como se cuenta cada paso del historial. */
export const ORDER_EVENT_LABEL: Record<OrderEventType, string> = {
  PLACED: 'Pedido hecho',
  CONFIRMED: 'Confirmado por el proveedor',
  REJECTED: 'Rechazado por el proveedor',
  CANCELLED: 'Cancelado',
  AVAILABILITY_PROPOSED: 'El proveedor propuso un despacho parcial',
  AVAILABILITY_ACCEPTED: 'El comprador aceptó el despacho parcial',
  PAYMENT_SUBMITTED: 'Comprobante de pago enviado',
  PAYMENT_APPROVED: 'Pago verificado por Suminia',
  PAYMENT_REJECTED: 'Comprobante rechazado por Suminia',
  PAYMENT_EXPIRED: 'Cancelado: no se recibió el pago a tiempo',
  SHIPPED: 'Despachado',
  INVOICE_ATTACHED: 'El proveedor adjuntó su factura a Suminia',
  SUMINIA_INVOICE_ATTACHED: 'Suminia emitió la factura al comprador',
  DELIVERED: 'Entregado',
  CLAIM_OPENED: 'El comprador abrió un reclamo',
  CLAIM_RESOLVED: 'Suminia resolvió el reclamo',
  RECEIVED: 'Cerrado: llegó completo y en buenas condiciones',
  REFUNDED: 'Pago devuelto al comprador',
  PAYOUT_PAID: 'Liquidado al proveedor',
};

/* El historial contado al comprador. Su relacion es con Suminia y no con el
   proveedor: los pasos se dicen en los cuatro de su pedido, lo que hizo el
   proveedor lo firma Suminia, y lo que es solo entre Suminia y el proveedor
   —su factura a Suminia, la liquidacion— no aparece. Nulo: no se muestra. */
export const BUYER_EVENT_LABEL: Record<OrderEventType, string | null> = {
  PLACED: 'Pedido realizado',
  PAYMENT_SUBMITTED: 'Comprobante de pago enviado',
  PAYMENT_APPROVED: 'Pedido recibido: pago confirmado',
  PAYMENT_REJECTED: 'Comprobante de pago rechazado',
  PAYMENT_EXPIRED: 'Cancelado: no se recibió el pago a tiempo',
  CONFIRMED: 'En preparación',
  AVAILABILITY_PROPOSED: 'Novedad: disponibilidad parcial del pedido',
  AVAILABILITY_ACCEPTED: 'Aprobaste el despacho parcial',
  REJECTED: 'Pedido no disponible',
  CANCELLED: 'Pedido cancelado',
  SHIPPED: 'Despachado',
  INVOICE_ATTACHED: null,
  SUMINIA_INVOICE_ATTACHED: 'Suminia emitió tu factura',
  DELIVERED: 'Entregado',
  CLAIM_OPENED: 'Reportaste una novedad en la entrega',
  CLAIM_RESOLVED: 'Suminia resolvió la novedad',
  RECEIVED: 'Cerrado: llegó completo y en buenas condiciones',
  REFUNDED: 'Reembolso realizado',
  PAYOUT_PAID: null,
};

/* El historial contado al proveedor. Su relacion es con Suminia, que le
   compra: lo que hizo la clinica lo firma Suminia, y lo que es solo entre
   Suminia y el comprador —su pago, su factura, su reembolso— no aparece. Nulo:
   no se muestra. */
export const SUPPLIER_EVENT_LABEL: Record<OrderEventType, string | null> = {
  PLACED: 'Orden de compra emitida por Suminia',
  PAYMENT_SUBMITTED: null,
  PAYMENT_APPROVED: null,
  PAYMENT_REJECTED: null,
  PAYMENT_EXPIRED: 'Cancelada por Suminia',
  CONFIRMED: 'Confirmaste la orden',
  AVAILABILITY_PROPOSED: 'Propusiste un despacho parcial',
  AVAILABILITY_ACCEPTED: 'Suminia aceptó el despacho parcial',
  REJECTED: 'No atendiste la orden',
  CANCELLED: 'Orden cancelada',
  SHIPPED: 'Despachada',
  INVOICE_ATTACHED: 'Adjuntaste tu factura a Suminia',
  SUMINIA_INVOICE_ATTACHED: null,
  DELIVERED: 'Entregada',
  CLAIM_OPENED: 'Suminia reportó una novedad en la entrega',
  CLAIM_RESOLVED: 'Suminia resolvió la novedad',
  RECEIVED: 'Cerrada: llegó completa y en buenas condiciones',
  REFUNDED: null,
  PAYOUT_PAID: 'Liquidada',
};

/* El estado que se muestra. Un pedido entregado pasa a "Cerrado" cuando se
   cierra para quien lo mira —el comprador al pasar los dias de reclamo,
   Suminia y el proveedor al pagarse la liquidacion—: el backend lo calcula y
   manda `closed`. */
export const displayStatus = (
  order: Pick<Order, 'status' | 'closed' | 'claims' | 'paymentMethod' | 'paymentStatus'>,
  side: 'buyer' | 'supplier' | 'staff' = 'staff',
): { label: string; className: string } => {
  if (order.claims.some((claim) => claim.status === 'OPEN')) {
    return {
      label: side === 'buyer' ? 'Novedad en revisión' : 'En reclamo',
      className: 'bg-danger',
    };
  }
  if (order.closed) {
    return { label: side === 'supplier' ? 'Cerrada' : 'Cerrado', className: 'bg-secondary' };
  }
  if (side === 'buyer') {
    const etapa = buyerStage(order);
    return { label: BUYER_STAGE_LABEL[etapa], className: BUYER_STAGE_CLASS[etapa] };
  }
  return {
    label: (side === 'supplier' ? ORDER_STATUS_LABEL_SUPPLIER : ORDER_STATUS_LABEL)[order.status],
    className: ORDER_STATUS_CLASS[order.status],
  };
};

/* ------------------------------------------------------------------------
   El pedido contado al comprador

   El comprador no ve los estados internos: "esperando confirmacion",
   "disponibilidad parcial" y "confirmado" le hacian pensar que Suminia no
   sabe que tiene en bodega. En el sector el cliente asume que hay inventario;
   lo que le importa es en que paso va su pedido, y son cuatro: recibido, en
   preparacion, despachado y entregado. Si hay una novedad —el proveedor solo
   tiene una parte— se le avisa aparte para que la apruebe, sin cambiar de
   paso.

   "Despachado" y no "en camino": en camino hace pensar que llega hoy, y
   puede tardar dias en transporte. Por eso va con su fecha estimada.
   ------------------------------------------------------------------------ */

export type BuyerStage =
  | 'awaitingPayment'
  | 'received'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export const buyerStage = (
  order: Pick<Order, 'status' | 'paymentMethod' | 'paymentStatus'>,
): BuyerStage => {
  switch (order.status) {
    case 'PLACED':
      /* Recibido es pedido mas pago confirmado. Por transferencia, antes de
         verificarlo el paso es el pago. */
      return order.paymentMethod === 'TRANSFER' && order.paymentStatus !== 'PAID'
        ? 'awaitingPayment'
        : 'received';
    case 'AWAITING_BUYER':
    case 'CONFIRMED':
      return 'preparing';
    case 'SHIPPED':
      return 'shipped';
    case 'DELIVERED':
      return 'delivered';
    case 'CANCELLED':
      return 'cancelled';
    case 'REJECTED':
      return 'rejected';
  }
};

export const BUYER_STAGE_LABEL: Record<BuyerStage, string> = {
  awaitingPayment: 'Pendiente de pago',
  received: 'Recibido',
  preparing: 'En preparación',
  shipped: 'Despachado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
  rejected: 'No disponible',
};

const BUYER_STAGE_CLASS: Record<BuyerStage, string> = {
  awaitingPayment: 'bg-warning',
  received: 'bg-primary',
  preparing: 'bg-primary',
  shipped: 'bg-info',
  delivered: 'bg-success',
  cancelled: 'bg-secondary',
  rejected: 'bg-danger',
};

/* Lo que significa cada paso, en la ficha del pedido. */
export const BUYER_STAGE_HINT: Record<BuyerStage, string> = {
  awaitingPayment: 'Esperando tu pago para enviar el pedido al proveedor.',
  received: 'Suminia recibió tu pedido y confirmó el pago.',
  preparing: 'El proveedor confirmó la disponibilidad y está preparando tus productos.',
  shipped: 'Tu pedido salió del proveedor y está en proceso de transporte.',
  delivered: 'Recibiste tu pedido.',
  cancelled: 'Se canceló.',
  rejected: 'El proveedor no pudo atenderlo.',
};

/* Los cinco pasos que ve el comprador. Cerrado no es una etapa del envio
   sino el final del despues de la venta: el comprador confirmo que llego
   bien, o pasaron los dias de reclamo. Por eso vive solo aqui. */
export type BuyerTimelineStep = 'received' | 'preparing' | 'shipped' | 'delivered' | 'closed';

export const BUYER_TIMELINE: { stage: BuyerTimelineStep; label: string }[] = [
  { stage: 'received', label: 'Recibido' },
  { stage: 'preparing', label: 'En preparación' },
  { stage: 'shipped', label: 'Despachado' },
  { stage: 'delivered', label: 'Entregado' },
  { stage: 'closed', label: 'Cerrado' },
];

/* Hasta que paso llego el pedido, como indice de BUYER_TIMELINE: -1 si
   todavia falta el pago, o si se cayo. */
export const buyerTimelinePosition = (
  order: Pick<Order, 'status' | 'paymentMethod' | 'paymentStatus' | 'closed'>,
): number => {
  if (order.closed) return BUYER_TIMELINE.length - 1;
  const etapa = buyerStage(order);
  return BUYER_TIMELINE.findIndex(({ stage }) => stage === etapa);
};

/* "lunes, 24 de noviembre": la estimada de entrega es un dia, sin hora. */
export const formatDeliveryDate = (iso: string): string =>
  new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

/* Lo que significa estar cerrado, para cada lado. */
export const CLOSED_HINT: Record<'buyer' | 'supplier' | 'staff', string> = {
  buyer: 'Entregado. Pasaron los días de reclamo: el pedido quedó cerrado.',
  supplier: 'Entregado y liquidado: el pedido quedó cerrado.',
  staff: 'Entregado y liquidado al proveedor: el pedido quedó cerrado.',
};

/* Entregado y todavia abierto para Suminia y el proveedor: lo que falta es
   pagarle al proveedor, y la frase dice en que punto va. Nulo para el
   comprador, o si aun corren los dias de reclamo: ahi basta con "Entregado". */
export const deliveredHint = (order: Order, side: 'buyer' | 'supplier' | 'staff'): string | null => {
  if (side === 'buyer' || order.status !== 'DELIVERED' || order.closed) return null;
  if (order.claims.some((claim) => claim.status === 'OPEN')) {
    return 'En reclamo: no se le paga al proveedor hasta que Suminia lo resuelva.';
  }
  if (order.payout) {
    return side === 'staff'
      ? `Liquidación ${order.payout.code} generada: falta transferirle al proveedor y adjuntar el comprobante.`
      : `Está en la liquidación ${order.payout.code}: Suminia te transfiere pronto.`;
  }
  if (order.payableAt && new Date(order.payableAt) <= new Date()) {
    const porComprador = order.events.some((event) => event.type === 'RECEIVED');
    const motivo = porComprador
      ? 'El comprador lo cerró: llegó completo y en buenas condiciones.'
      : 'Pasaron los días de reclamo.';
    return side === 'staff'
      ? `${motivo} Listo para liquidar al proveedor.`
      : `${motivo} Entra en tu próxima liquidación.`;
  }
  return null;
};

/* El comprador lo ve cerrado por dos caminos: lo cerro el mismo, o se
   acabaron los dias de reclamo. La frase dice cual. */
export const closedHint = (order: Order, side: 'buyer' | 'supplier' | 'staff'): string =>
  side === 'buyer' && order.events.some((event) => event.type === 'RECEIVED')
    ? 'Confirmaste que el pedido llegó completo y en buenas condiciones: quedó cerrado.'
    : CLOSED_HINT[side];

/* Las novedades que el comprador puede reportar de una entrega, en el
   orden en que suelen pasar. */
export const CLAIM_REASON_LABEL: Record<ClaimReason, string> = {
  MISSING_ITEMS: 'Productos faltantes',
  EXPIRED: 'Producto vencido o con vencimiento corto',
  WRONG_PRODUCT: 'Producto equivocado',
  DAMAGED: 'Producto quebrado o en mal estado',
  DEFECTIVE: 'Producto defectuoso',
  OTHER: 'Otra novedad',
};

/* ------------------------------------------------------------------------
   Novedades del pedido

   Dos puertas: lo comercial —lo que mide el servicio del proveedor— y los
   eventos de calidad o seguridad, que son reportes de vigilancia. Cada
   novedad lleva su categoria para sacar indicadores por proveedor y por
   producto. */
export type OrderNoteKind = 'commercial' | 'quality';

export const ORDER_NOTE_KINDS: Record<
  OrderNoteKind,
  { title: string; formTitle: string; description: string; categories: OrderNoteCategory[] }
> = {
  commercial: {
    title: 'Reportar novedad del pedido',
    formTitle: 'Reportar novedad',
    description: 'Faltantes, devoluciones, entregas, facturación y otras novedades comerciales.',
    categories: [
      'SHORTAGE',
      'WRONG_PRODUCT',
      'DAMAGED',
      'QUALITY_ISSUE',
      'LOT_EXPIRY',
      'LATE_DELIVERY',
      'BILLING',
      'RETURN',
      'OTHER',
    ],
  },
  quality: {
    title: 'Reportar evento de calidad o seguridad',
    formTitle: 'Reportar evento de calidad o seguridad',
    description: 'Reportes asociados a farmacovigilancia, tecnovigilancia y reactivovigilancia.',
    categories: ['PHARMACOVIGILANCE', 'TECHNOVIGILANCE', 'REACTIVOVIGILANCE'],
  },
};

export const ORDER_NOTE_CATEGORY_LABEL: Record<OrderNoteCategory, string> = {
  SHORTAGE: 'Productos faltantes',
  WRONG_PRODUCT: 'Producto incorrecto',
  DAMAGED: 'Producto averiado',
  QUALITY_ISSUE: 'Problema de calidad',
  LOT_EXPIRY: 'Inconsistencia en lote o vencimiento',
  LATE_DELIVERY: 'Retraso en la entrega',
  BILLING: 'Inconsistencia en la facturación',
  RETURN: 'Solicitud de devolución',
  OTHER: 'Otro',
  PHARMACOVIGILANCE: 'Farmacovigilancia (medicamentos)',
  TECHNOVIGILANCE: 'Tecnovigilancia (dispositivos médicos)',
  REACTIVOVIGILANCE: 'Reactivovigilancia (reactivos de diagnóstico in vitro)',
};

export const orderNoteKind = (category: OrderNoteCategory): OrderNoteKind =>
  ORDER_NOTE_KINDS.quality.categories.includes(category) ? 'quality' : 'commercial';
