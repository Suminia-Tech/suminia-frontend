/* API publica del modulo. Nada fuera de modules/orders debe importar rutas
   internas (../api, ../ui): solo lo que se exporta aqui. */

export { CheckoutScreen } from './ui/CheckoutScreen';
/* El resumen por envio, con el envio gratuito de cada uno: lo usa el carrito. */
export { OrderSummary, ShipmentFreeShipping, ShipmentTotals } from './ui/common/OrderSummary';
/* Los productos que completan un envio, que la pagina toma de products y
   cart; y el aviso del catalogo de que un producto suma a un envio. */
export { EligibleProductsProvider } from './ui/common/shipmentShared';
export { ShipmentHint } from './ui/buyer/ShipmentHint';

export { MyOrdersScreen } from './ui/buyer/MyOrdersScreen';
export { BuyerOrderDetailScreen } from './ui/buyer/OrderDetailScreen';

export { SupplierOrdersScreen } from './ui/supplier/SupplierOrdersScreen';
export { SupplierOrderDetailScreen } from './ui/supplier/SupplierOrderDetailScreen';

/* El personal de Suminia los ve todos: no opera, liquida. */
export { StaffOrdersScreen } from './ui/staff/StaffOrdersScreen';
export { StaffOrderDetailScreen } from './ui/staff/StaffOrderDetailScreen';
/* Las bandejas del dinero: pagos por verificar, devoluciones, facturas. */
export { StaffOrdersQueueScreen } from './ui/staff/StaffOrdersQueueScreen';
export { StaffPaymentsLayout } from './ui/staff/StaffPaymentsLayout';

/* La cotizacion formal: sale del carrito y se convierte en pedido. */
export { CreateQuoteButton } from './ui/buyer/CreateQuoteButton';
export { QuotesScreen } from './ui/buyer/QuotesScreen';
export { QuoteDetailScreen } from './ui/buyer/QuoteDetailScreen';

export { useGetBillingQuery, useGetOrdersQuery } from './api/ordersApi';

export type { MonthlyBilling, Order, OrderItem, OrderStatus } from './model/order.types';
export { default as ordersListReducer } from './model/ordersListSlice';
