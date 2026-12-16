import { baseApi } from '@/shared/api/baseApi';
import type { ApiResponse } from '@/shared/api/types';

import type {
  Logistics,
  LogisticsSimulation,
  SaveCoverageRequest,
  SaveDeliveryTimesRequest,
  SaveRatesRequest,
  SaveScheduleRequest,
  SimulateLogisticsRequest,
} from '../model/logistics.types';

/* Las condiciones logisticas se leen con el proveedor (getSupplier, campo
   logistics) y se guardan por bloque: cada pantalla manda solo lo suyo.
   Guardar invalida al proveedor para que la pantalla principal y el
   Resumen vean el estado nuevo. */

const invalidaProveedor = (_r: unknown, _e: unknown, { id }: { id: string }) => [
  { type: 'Supplier' as const, id },
  { type: 'Supplier' as const, id: 'LIST' },
];

export const logisticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    saveCoverage: builder.mutation<
      ApiResponse<Logistics>,
      { id: string; data: SaveCoverageRequest }
    >({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}/logistics/coverage`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: invalidaProveedor,
    }),
    saveShippingRates: builder.mutation<
      ApiResponse<Logistics>,
      { id: string; data: SaveRatesRequest }
    >({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}/logistics/rates`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: invalidaProveedor,
    }),
    saveDeliveryTimes: builder.mutation<
      ApiResponse<Logistics>,
      { id: string; data: SaveDeliveryTimesRequest }
    >({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}/logistics/delivery-times`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: invalidaProveedor,
    }),
    saveSchedule: builder.mutation<
      ApiResponse<Logistics>,
      { id: string; data: SaveScheduleRequest }
    >({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}/logistics/schedule`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: invalidaProveedor,
    }),
    /* Mutacion y no consulta: no guarda nada, pero cada prueba lleva los
       borradores y no tiene sentido cachearla. */
    simulateLogistics: builder.mutation<
      ApiResponse<LogisticsSimulation>,
      { id: string; data: SimulateLogisticsRequest }
    >({
      query: ({ id, data }) => ({
        url: `/suppliers/${id}/logistics/simulate`,
        method: 'POST',
        body: data,
      }),
    }),
  }),
});

export const {
  useSaveCoverageMutation,
  useSaveShippingRatesMutation,
  useSaveDeliveryTimesMutation,
  useSaveScheduleMutation,
  useSimulateLogisticsMutation,
} = logisticsApi;
