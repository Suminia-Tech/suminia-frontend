import { baseApi } from '@/shared/api/baseApi';
import type { ApiResponse } from '@/shared/api/types';

import type {
  NotificationCategory,
  NotificationFilter,
  NotificationPage,
} from '../model/notification.types';

/* Los avisos de quien tiene la sesion abierta. El backend los acota al
   usuario del token: no hay id que pasar.

   Todas las consultas comparten la etiqueta LIST: marcar uno como leido
   refresca a la vez la campana y la pagina de notificaciones, con el filtro
   que tenga cada una. */
export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<ApiResponse<NotificationPage>, NotificationFilter | void>({
      query: (filter) => ({
        url: '/notifications',
        params: {
          limit: filter?.limit ?? 20,
          page: filter?.page ?? 1,
          ...(filter?.category ? { category: filter.category } : {}),
          ...(filter?.unreadOnly ? { status: 'unread' } : {}),
          ...(filter?.priorityOnly ? { priority: 'high' } : {}),
          ...(filter?.sort ? { sort: filter.sort } : {}),
        },
      }),
      providesTags: [{ type: 'Notification', id: 'LIST' }],
    }),

    markNotificationRead: builder.mutation<ApiResponse<null>, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: [{ type: 'Notification', id: 'LIST' }],
    }),

    /* Abrir la campana: el contador vuelve a cero. */
    markNotificationsSeen: builder.mutation<ApiResponse<null>, void>({
      query: () => ({ url: '/notifications/seen', method: 'PATCH' }),
      invalidatesTags: [{ type: 'Notification', id: 'LIST' }],
    }),

    /* Con categoria, solo las de esa etiqueta. */
    markAllNotificationsRead: builder.mutation<
      ApiResponse<null>,
      NotificationCategory | null | void
    >({
      query: (category) => ({
        url: '/notifications/read-all',
        method: 'PATCH',
        params: category ? { category } : undefined,
      }),
      invalidatesTags: [{ type: 'Notification', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationsSeenMutation,
} = notificationsApi;
