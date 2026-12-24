import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { EMPTY_STAFF_FILTERS, type StaffOrderFilters } from '../lib/staffFilters';

/* La pestaña, la pagina y los filtros de cada listado de pedidos. Viven en el
   store y no en la pantalla para que abrir un pedido y volver no deje la
   lista otra vez en "Todos" y en la primera pagina: la pantalla se desmonta
   al entrar al detalle y, con estado propio, arrancaba de cero.

   Uno por listado —el del comprador, el del proveedor, el del personal y cada
   bandeja del dinero—, porque cada uno se filtra a su manera. */

/* La busqueda y los filtros del comprador: por pedido o producto, por fecha,
   por sede de entrega y por estado del pago. Fechas "2026-11-05". El
   proveedor usa los mismos para su busqueda y sus fechas, y el departamento
   de destino, que es solo suyo. */
export interface BuyerOrderFilters {
  search: string;
  from: string;
  to: string;
  locationId: string;
  payment: string;
  department: string;
}

export const EMPTY_BUYER_FILTERS: BuyerOrderFilters = {
  search: '',
  from: '',
  to: '',
  locationId: '',
  payment: '',
  department: '',
};

export interface OrdersListState {
  status: string;
  page: number;
  staffFilters: StaffOrderFilters;
  buyerFilters: BuyerOrderFilters;
}

export const EMPTY_ORDERS_LIST: OrdersListState = {
  status: '',
  page: 1,
  staffFilters: EMPTY_STAFF_FILTERS,
  buyerFilters: EMPTY_BUYER_FILTERS,
};

type State = Record<string, OrdersListState>;

const ordersListSlice = createSlice({
  name: 'ordersList',
  initialState: {} as State,
  reducers: {
    /* Cambiar la pestaña o los filtros vuelve a la primera pagina: quedarse
       en la 4 tras filtrar suele dejar la lista vacia sin motivo aparente. */
    setOrdersStatus: (state, action: PayloadAction<{ key: string; status: string }>) => {
      const actual = state[action.payload.key] ?? EMPTY_ORDERS_LIST;
      state[action.payload.key] = { ...actual, status: action.payload.status, page: 1 };
    },
    setOrdersStaffFilters: (
      state,
      action: PayloadAction<{ key: string; filters: StaffOrderFilters }>,
    ) => {
      const actual = state[action.payload.key] ?? EMPTY_ORDERS_LIST;
      state[action.payload.key] = { ...actual, staffFilters: action.payload.filters, page: 1 };
    },
    setOrdersBuyerFilters: (
      state,
      action: PayloadAction<{ key: string; filters: BuyerOrderFilters }>,
    ) => {
      const actual = state[action.payload.key] ?? EMPTY_ORDERS_LIST;
      state[action.payload.key] = { ...actual, buyerFilters: action.payload.filters, page: 1 };
    },
    setOrdersPage: (state, action: PayloadAction<{ key: string; page: number }>) => {
      const actual = state[action.payload.key] ?? EMPTY_ORDERS_LIST;
      state[action.payload.key] = { ...actual, page: action.payload.page };
    },
  },
});

export const { setOrdersStatus, setOrdersStaffFilters, setOrdersBuyerFilters, setOrdersPage } =
  ordersListSlice.actions;
export default ordersListSlice.reducer;
