import { baseApi } from '@/shared/api/baseApi';
import type { ApiResponse } from '@/shared/api/types';

import type { Activity, ActivityQuery, Insights, Tasks } from '../model/insights.types';

export const insightsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /* Los pedidos mueven los indicadores: se invalida con la lista. */
    getInsights: builder.query<ApiResponse<Insights>, number>({
      query: (months) => ({ url: '/insights', params: { months } }),
      providesTags: [{ type: 'Order', id: 'LIST' }],
    }),
    /* Lo pendiente cruza pedidos, empresas y productos: se refresca con
       cualquiera de los tres, y al volver a la pantalla. */
    getTasks: builder.query<ApiResponse<Tasks>, void>({
      query: () => ({ url: '/insights/tasks' }),
      providesTags: [
        { type: 'Order', id: 'LIST' },
        'Supplier',
        'Buyer',
        'Product',
      ],
      keepUnusedDataFor: 0,
    }),
    /* Se carga por paginas, de la mas reciente hacia atras: la cache es una
       por filtro —sin el cursor— y cada pagina nueva se agrega al final. Al
       cambiar un filtro se pide desde el principio. */
    getActivity: builder.query<ApiResponse<Activity>, ActivityQuery>({
      query: (params) => ({
        url: '/insights/activity',
        params: Object.fromEntries(Object.entries(params).filter(([, v]) => Boolean(v))),
      }),
      serializeQueryArgs: ({ queryArgs }) => {
        const { before: _before, ...filtro } = queryArgs;
        void _before;
        return filtro;
      },
      merge: (cache, nueva, { arg }) => {
        if (!arg.before) return nueva;
        cache.data.items.push(...nueva.data.items);
        cache.data.nextBefore = nueva.data.nextBefore;
      },
      forceRefetch: ({ currentArg, previousArg }) => currentArg?.before !== previousArg?.before,
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetActivityQuery, useGetInsightsQuery, useGetTasksQuery } = insightsApi;
