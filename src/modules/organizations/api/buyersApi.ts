import { baseApi } from '@/shared/api/baseApi';
import { toDatatableQuery } from '@/shared/api/datatable';
import type {
  ApiResponse,
  DatatableParams,
  PaginatedResponse,
  SignedUrl,
  UploadTicket,
} from '@/shared/api/types';

import type { Buyer, UpdateBuyerRequest } from '../model/buyer.types';
import type {
  OrganizationDocumentType,
  OrganizationStatusChange,
  StatusDecisionRequest,
} from '../model/organization.types';
import type {
  ConfirmSupplierDocumentRequest,
  ReviewDocumentRequest,
  SaveSupplierDeclarationRequest,
} from '../model/supplier.types';

export const buyersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBuyers: builder.query<PaginatedResponse<Buyer>, DatatableParams | void>({
      query: (params) => ({ url: '/buyers', params: toDatatableQuery(params ?? {}) }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.data.map(({ id }) => ({ type: 'Buyer' as const, id })),
              { type: 'Buyer' as const, id: 'LIST' },
            ]
          : [{ type: 'Buyer' as const, id: 'LIST' }],
    }),

    getBuyer: builder.query<ApiResponse<Buyer>, string>({
      query: (id) => `/buyers/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Buyer', id }],
    }),

    /* Los documentos legales del comprador: los mismos tres pasos que los del
       proveedor, contra /buyers. */
    createBuyerDocumentUploadUrl: builder.mutation<
      ApiResponse<UploadTicket>,
      { organizationId: string; contentType: string; type?: OrganizationDocumentType }
    >({
      query: ({ organizationId, contentType, type }) => ({
        url: `/buyers/${organizationId}/documents/upload-url`,
        method: 'POST',
        body: { contentType, ...(type && { type }) },
      }),
    }),

    confirmBuyerDocument: builder.mutation<
      ApiResponse<Buyer>,
      { organizationId: string; data: ConfirmSupplierDocumentRequest }
    >({
      query: ({ organizationId, data }) => ({
        url: `/buyers/${organizationId}/documents`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { organizationId }) => [
        { type: 'Buyer', id: organizationId },
      ],
    }),

    getBuyerDocumentUrl: builder.mutation<
      ApiResponse<SignedUrl>,
      { organizationId: string; documentId: string }
    >({
      query: ({ organizationId, documentId }) => ({
        url: `/buyers/${organizationId}/documents/${documentId}/url`,
        method: 'GET',
      }),
    }),

    reviewBuyerDocument: builder.mutation<
      ApiResponse<Buyer>,
      { organizationId: string; documentId: string; data: ReviewDocumentRequest }
    >({
      query: ({ organizationId, documentId, data }) => ({
        url: `/buyers/${organizationId}/documents/${documentId}/review`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { organizationId }) => [
        { type: 'Buyer', id: organizationId },
      ],
    }),

    updateBuyer: builder.mutation<
      ApiResponse<Buyer>,
      { id: string; data: UpdateBuyerRequest }
    >({
      query: ({ id, data }) => ({ url: `/buyers/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Buyer', id },
        { type: 'Buyer', id: 'LIST' },
      ],
    }),

    /* La misma declaracion de autocontrol que firma el proveedor. */
    saveBuyerDeclaration: builder.mutation<
      ApiResponse<Buyer>,
      { buyerId: string; data: SaveSupplierDeclarationRequest }
    >({
      query: ({ buyerId, data }) => ({
        url: `/buyers/${buyerId}/declaration`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { buyerId }) => [{ type: 'Buyer', id: buyerId }],
    }),

    /* La constancia interna de las decisiones sobre la empresa. */
    getBuyerStatusHistory: builder.query<ApiResponse<OrganizationStatusChange[]>, string>({
      query: (id) => `/buyers/${id}/status-history`,
      providesTags: (_result, _error, id) => [{ type: 'Buyer', id: `HISTORY-${id}` }],
    }),

    /* Aprobar pasa la organizacion de PENDING a ACTIVE, que es lo que la
       habilita a operar. Invalida la lista porque el estado se muestra ahi. */
    /* El registro esta completo: se pide a Suminia que lo valide. */
    requestBuyerValidation: builder.mutation<ApiResponse<Buyer>, string>({
      query: (id) => ({ url: `/buyers/${id}/validation-request`, method: 'POST' }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Buyer', id }],
    }),

    approveBuyer: builder.mutation<ApiResponse<Buyer>, StatusDecisionRequest>({
      query: ({ id, reason }) => ({
        url: `/buyers/${id}/approve`,
        method: 'PATCH',
        body: { reason: reason?.trim() || undefined },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Buyer', id: `HISTORY-${id}` },
        { type: 'Buyer', id },
        { type: 'Buyer', id: 'LIST' },
      ],
    }),

    /* Rechazar, suspender y reactivar son la misma decision del personal
       interno sobre si una empresa puede operar, y el backend valida que la
       transicion tenga sentido desde el estado actual. */
    rejectBuyer: builder.mutation<ApiResponse<Buyer>, StatusDecisionRequest>({
      query: ({ id, reason }) => ({
        url: `/buyers/${id}/reject`,
        method: 'PATCH',
        body: { reason: reason?.trim() || undefined },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Buyer', id: `HISTORY-${id}` },
        { type: 'Buyer', id },
        { type: 'Buyer', id: 'LIST' },
      ],
    }),

    suspendBuyer: builder.mutation<ApiResponse<Buyer>, StatusDecisionRequest>({
      query: ({ id, reason }) => ({
        url: `/buyers/${id}/suspend`,
        method: 'PATCH',
        body: { reason: reason?.trim() || undefined },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Buyer', id: `HISTORY-${id}` },
        { type: 'Buyer', id },
        { type: 'Buyer', id: 'LIST' },
      ],
    }),

    reactivateBuyer: builder.mutation<ApiResponse<Buyer>, StatusDecisionRequest>({
      query: ({ id, reason }) => ({
        url: `/buyers/${id}/reactivate`,
        method: 'PATCH',
        body: { reason: reason?.trim() || undefined },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Buyer', id: `HISTORY-${id}` },
        { type: 'Buyer', id },
        { type: 'Buyer', id: 'LIST' },
      ],
    }),

    deleteBuyer: builder.mutation<ApiResponse<void>, string>({
      query: (id) => ({ url: `/buyers/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Buyer', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetBuyerStatusHistoryQuery,
  useGetBuyersQuery,
  useGetBuyerQuery,
  useUpdateBuyerMutation,
  useSaveBuyerDeclarationMutation,
  useCreateBuyerDocumentUploadUrlMutation,
  useConfirmBuyerDocumentMutation,
  useGetBuyerDocumentUrlMutation,
  useReviewBuyerDocumentMutation,
  useApproveBuyerMutation,
  useRejectBuyerMutation,
  useSuspendBuyerMutation,
  useReactivateBuyerMutation,
  useDeleteBuyerMutation,
  useRequestBuyerValidationMutation,
} = buyersApi;
