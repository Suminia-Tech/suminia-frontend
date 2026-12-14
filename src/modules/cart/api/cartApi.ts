import { baseApi } from '@/shared/api/baseApi';
import type { ApiResponse } from '@/shared/api/types';

import type {
  AddCartItemRequest,
  Cart,
  UpdateCartItemRequest,
} from '../model/cart.types';

/* Las cinco operaciones del carrito.

   Todas devuelven el carrito entero, de modo que no hace falta un slice que lo
   guarde aparte: la respuesta de cada mutacion refresca la cache y la cabecera
   y la pagina del carrito leen lo mismo. Una segunda copia en el cliente solo
   podria desincronizarse, y desincronizada enseña un total que no es el que se
   va a cobrar.

   Quitar una linea o cambiar su cantidad se pinta en el acto, y la respuesta
   de la mutacion —que trae el carrito recalculado— reemplaza la cache sin
   volver a pedirlo: esperar al borrado y luego a una segunda lectura dejaba
   el producto en pantalla varios segundos. Si falla, se deshace. Solo se
   vuelve a pedir el resumen del pedido, que calcula el envio (PREVIEW). */

type CartMutationApi = {
  dispatch: (action: unknown) => unknown;
  queryFulfilled: Promise<{ data: ApiResponse<Cart> }>;
};

/* Las cuentas provisionales de un carrito tocado a mano, hasta que llega la
   del backend. */
const recalcula = (cart: Cart) => {
  cart.groups = cart.groups.filter((group) => group.items.length > 0);
  for (const group of cart.groups) {
    group.subtotal = group.items.reduce((suma, item) => suma + item.subtotal, 0);
  }
  cart.itemCount = cart.groups.reduce((suma, group) => suma + group.items.length, 0);
  cart.subtotal = cart.groups.reduce((suma, group) => suma + group.subtotal, 0);
};

const optimista = async (
  { dispatch, queryFulfilled }: CartMutationApi,
  cambio: (cart: Cart) => void,
) => {
  const parche = dispatch(
    cartApi.util.updateQueryData('getCart', undefined, (draft) => {
      cambio(draft.data);
      recalcula(draft.data);
    }),
  ) as { undo: () => void };
  try {
    const { data } = await queryFulfilled;
    dispatch(cartApi.util.upsertQueryData('getCart', undefined, data));
  } catch {
    parche.undo();
  }
};

export const cartApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCart: builder.query<ApiResponse<Cart>, void>({
      query: () => '/cart',
      providesTags: [{ type: 'Cart', id: 'MINE' }],
    }),

    addCartItem: builder.mutation<ApiResponse<Cart>, AddCartItemRequest>({
      query: (body) => ({ url: '/cart/items', method: 'POST', body }),
      invalidatesTags: [{ type: 'Cart', id: 'MINE' }],
    }),

    updateCartItem: builder.mutation<ApiResponse<Cart>, UpdateCartItemRequest>({
      query: ({ id, quantity }) => ({
        url: `/cart/items/${id}`,
        method: 'PATCH',
        body: { quantity },
      }),
      invalidatesTags: [{ type: 'Cart', id: 'PREVIEW' }],
      onQueryStarted: ({ id, quantity }, api) =>
        optimista(api, (cart) => {
          for (const item of cart.groups.flatMap((group) => group.items)) {
            if (item.id === id) {
              item.quantity = quantity;
              item.subtotal = item.unitPrice * quantity;
            }
          }
        }),
    }),

    removeCartItem: builder.mutation<ApiResponse<Cart>, string>({
      query: (id) => ({ url: `/cart/items/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Cart', id: 'PREVIEW' }],
      onQueryStarted: (id, api) =>
        optimista(api, (cart) => {
          for (const group of cart.groups) {
            group.items = group.items.filter((item) => item.id !== id);
          }
        }),
    }),

    clearCart: builder.mutation<ApiResponse<Cart>, void>({
      query: () => ({ url: '/cart', method: 'DELETE' }),
      invalidatesTags: [{ type: 'Cart', id: 'MINE' }],
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddCartItemMutation,
  useUpdateCartItemMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
} = cartApi;
