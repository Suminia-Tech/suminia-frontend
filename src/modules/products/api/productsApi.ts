import { baseApi } from '@/shared/api/baseApi';
import { toDatatableQuery } from '@/shared/api/datatable';
import type {
  ApiResponse,
  DatatableParams,
  PaginatedResponse,
} from '@/shared/api/types';

import type {
  CatalogFacets,
  CatalogMedicineDetail,
  CatalogMedicineSearchResult,
  CatalogRegistration,
  ConfirmDocumentRequest,
  ConfirmImageRequest,
  CreateCategoryRequest,
  CreateProductRequest,
  DocumentUrl,
  MedicineOffer,
  PresentationRequest,
  Product,
  ProductCategory,
  ProductMetrics,
  ReviewProductRequest,
  UpdateCategoryRequest,
  UpdateImageRequest,
  UpdatePresentationRequest,
  UpdateProductRequest,
  UploadTicket,
} from '../model/product.types';

/* El mismo endpoint sirve dos lecturas del catalogo: el backend decide segun
   quien pregunta. Un proveedor recibe el suyo completo, con borradores; los
   demas solo lo publicado por empresas habilitadas. Aqui no hay que hacer nada
   distinto para cada caso. */
/* El catalogo publico no entiende el filtro generico.

   Los endpoints de dentro reciben `filter[campo]=valor`, que es lo que arma
   `toDatatableQuery` y lo que espera el FilterValidationPipe. El controlador
   publico no lo usa a proposito: acepta la categoria como parametro suelto para
   no abrir al mundo un filtro que acepta varios campos. Es una decision del
   backend, y razonable; lo que faltaba era que el cliente la respetara.

   Sin esto, `/catalog` mandaba `filter[categoryId]`, el controlador lo ignoraba
   y devolvia el catalogo entero: elegir una categoria sin haber entrado no
   filtraba nada, y se leia como que el selector estaba roto. */
/* Los del panel de filtros viajan sueltos, cada uno con su nombre: el
   controlador publico los acepta uno a uno. */
const FILTROS_PUBLICOS = [
  'categoryId',
  'type',
  'brand',
  'manufacturer',
  'inStock',
  'shippingType',
  'deliveryTime',
] as const;

const toPublicQuery = (params: DatatableParams) => {
  const { filter, ...resto } = params;
  const sueltos: Record<string, string> = {};
  const otros: Record<string, string> = {};
  for (const [clave, valor] of Object.entries(filter ?? {})) {
    if ((FILTROS_PUBLICOS as readonly string[]).includes(clave)) sueltos[clave] = String(valor);
    else otros[clave] = valor;
  }

  return { ...toDatatableQuery({ ...resto, filter: otros }), ...sueltos };
};

export const productsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /* Los mismos search y filter[...] del listado. */
    getProductMetrics: builder.query<
      ApiResponse<ProductMetrics>,
      { search?: string; filter?: Record<string, string> }
    >({
      query: ({ search, filter }) => ({
        url: '/products/metrics',
        params: toDatatableQuery({ search, filter }),
      }),
      providesTags: [{ type: 'Product', id: 'LIST' }],
    }),

    getProducts: builder.query<PaginatedResponse<Product>, DatatableParams | void>({
      query: (params) => ({ url: '/products', params: toDatatableQuery(params ?? {}) }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.data.map(({ id }) => ({ type: 'Product' as const, id })),
              { type: 'Product' as const, id: 'LIST' },
            ]
          : [{ type: 'Product' as const, id: 'LIST' }],
    }),

    /* Con la sede de "Entregar en", el comprador recibe ademas el envio y la
       entrega a ese destino. */
    getProduct: builder.query<
      ApiResponse<Product>,
      string | { id: string; deliveryLocationId?: string }
    >({
      query: (arg) =>
        typeof arg === 'string'
          ? `/products/${arg}`
          : {
              url: `/products/${arg.id}`,
              params: arg.deliveryLocationId ? { deliveryLocationId: arg.deliveryLocationId } : {},
            },
      providesTags: (_result, _error, arg) => [
        { type: 'Product', id: typeof arg === 'string' ? arg : arg.id },
      ],
    }),

    /* Las categorias son el vocabulario del marketplace y no cambian mientras
       alguien trabaja, de modo que no hace falta invalidarlas nunca. */
    /* El maestro del INVIMA. No lleva tags de cache invalidables porque no lo
       escribe nadie desde la aplicacion: lo sincroniza un script contra el
       dataset oficial, de modo que dentro de una sesion no cambia. */
    searchCatalogMedicines: builder.query<
      ApiResponse<CatalogMedicineSearchResult[]>,
      string
    >({
      query: (search) => ({
        url: '/products/catalog/medicines',
        params: { search },
      }),
    }),

    /* Los registros de dispositivos, reactivos y productos de higiene: el
       mismo buscador del INVIMA para lo que no es medicamento. */
    searchCatalogRegistrations: builder.query<ApiResponse<CatalogRegistration[]>, string>({
      query: (search) => ({
        url: '/products/catalog/registrations',
        params: { search },
      }),
    }),

    /* Las presentaciones van aparte del buscador porque son decenas por
       medicamento: se piden cuando ya se eligio uno. */
    getCatalogMedicine: builder.query<ApiResponse<CatalogMedicineDetail>, string>({
      query: (id) => `/products/catalog/medicines/${id}`,
    }),

    /* Quien mas vende este mismo medicamento. Es la consulta por la que existe
       el maestro: sin ella el comprador no puede comparar. */
    getMedicineOffers: builder.query<ApiResponse<MedicineOffer[]>, string>({
      query: (productId) => `/products/${productId}/offers`,
      providesTags: (_result, _error, productId) => [
        { type: 'Product' as const, id: productId },
      ],
    }),

/* El catalogo que se ve sin haber entrado. Va contra /public/products, que
       en el backend es un controlador propio y sin guardas: lo que Suminia
       publica al mundo es una lista corta y explicita, no lo que quede de
       aflojar las guardas de los endpoints de dentro.

       Estas respuestas nunca traen precios. No es que la pantalla los tape: no
       vienen. */
    getPublicProducts: builder.query<PaginatedResponse<Product>, DatatableParams | void>({
      query: (params) => ({
        url: '/public/products',
        params: toPublicQuery(params ?? {}),
      }),
    }),

    getPublicProduct: builder.query<ApiResponse<Product>, string>({
      query: (id) => `/public/products/${id}`,
    }),

    /* El registro sanitario o la ficha tecnica de un producto publicado, sin
       sesion. Mutacion porque el enlace caduca: cachearlo serviria uno
       vencido. */
    getPublicDocumentUrl: builder.mutation<
      ApiResponse<DocumentUrl>,
      { productId: string; documentId: string }
    >({
      query: ({ productId, documentId }) => ({
        url: `/public/products/${productId}/documents/${documentId}/url`,
        method: 'GET',
      }),
    }),

    /* Los favoritos del usuario. La lista se pide entera —son pocos— y de ella
       sale tambien si un producto concreto tiene el corazon puesto. */
    getFavorites: builder.query<ApiResponse<Product[]>, void>({
      query: () => '/products/favorites',
      providesTags: [{ type: 'Product', id: 'FAVORITES' }],
    }),

    setFavorite: builder.mutation<ApiResponse<null>, { productId: string; favorite: boolean }>({
      query: ({ productId, favorite }) => ({
        url: `/products/${productId}/favorite`,
        method: favorite ? 'PUT' : 'DELETE',
      }),
      /* El corazon cambia en cuanto se pulsa y no al volver la respuesta: es
         un gesto que tiene que sentirse inmediato. Si el servidor falla, se
         deshace. */
      async onQueryStarted({ productId, favorite }, { dispatch, queryFulfilled }) {
        const parche = dispatch(
          productsApi.util.updateQueryData('getFavorites', undefined, (draft) => {
            if (!favorite) {
              draft.data = draft.data.filter((product) => product.id !== productId);
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          parche.undo();
        }
      },
      invalidatesTags: [{ type: 'Product', id: 'FAVORITES' }],
    }),

    getPublicCategories: builder.query<ApiResponse<ProductCategory[]>, void>({
      query: () => '/public/products/categories',
    }),

    /* Las marcas y fabricantes de lo publicado, acotados a la categoria y al
       tipo elegidos, para el panel de filtros del catalogo. */
    getCatalogFacets: builder.query<
      ApiResponse<CatalogFacets>,
      { categoryId?: string; type?: string }
    >({
      query: ({ categoryId, type }) => ({
        url: '/public/products/facets',
        params: { ...(categoryId ? { categoryId } : {}), ...(type ? { type } : {}) },
      }),
    }),

    createCategory: builder.mutation<
      ApiResponse<ProductCategory>,
      CreateCategoryRequest
    >({
      query: (data) => ({
        url: '/products/categories',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: [{ type: 'Product', id: 'CATEGORIES' }],
    }),

    updateCategory: builder.mutation<
      ApiResponse<ProductCategory>,
      { id: string; data: UpdateCategoryRequest }
    >({
      query: ({ id, data }) => ({
        url: `/products/categories/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: [{ type: 'Product', id: 'CATEGORIES' }],
    }),

    deleteCategory: builder.mutation<ApiResponse<void>, string>({
      query: (id) => ({ url: `/products/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Product', id: 'CATEGORIES' }],
    }),

    getCategories: builder.query<ApiResponse<ProductCategory[]>, void>({
      query: () => '/products/categories',
      providesTags: [{ type: 'Product', id: 'CATEGORIES' }],
    }),

    createProduct: builder.mutation<ApiResponse<Product>, CreateProductRequest>({
      query: (data) => ({ url: '/products', method: 'POST', body: data }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }],
    }),

    updateProduct: builder.mutation<
      ApiResponse<Product>,
      { id: string; data: UpdateProductRequest }
    >({
      query: ({ id, data }) => ({ url: `/products/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    deleteProduct: builder.mutation<ApiResponse<void>, string>({
      query: (id) => ({ url: `/products/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }],
    }),

    /* Los formatos cuelgan de su producto en la ruta, nunca sueltos: es lo que
       hace que la comprobacion de propiedad pase siempre por el producto. Todas
       estas mutaciones devuelven el producto entero ya actualizado. */
    addPresentation: builder.mutation<
      ApiResponse<Product>,
      { productId: string; data: PresentationRequest }
    >({
      query: ({ productId, data }) => ({
        url: `/products/${productId}/presentations`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    updatePresentation: builder.mutation<
      ApiResponse<Product>,
      { productId: string; presentationId: string; data: UpdatePresentationRequest }
    >({
      query: ({ productId, presentationId, data }) => ({
        url: `/products/${productId}/presentations/${presentationId}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    removePresentation: builder.mutation<
      ApiResponse<Product>,
      { productId: string; presentationId: string }
    >({
      query: ({ productId, presentationId }) => ({
        url: `/products/${productId}/presentations/${presentationId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    /* Imagenes: el backend firma el permiso y confirma, pero los bytes no pasan
       por el. El paso intermedio contra S3 lo hace useImageUpload, no RTK
       Query, porque no va contra nuestra API. */
    createImageUploadUrl: builder.mutation<
      ApiResponse<UploadTicket>,
      { productId: string; contentType: string }
    >({
      query: ({ productId, contentType }) => ({
        url: `/products/${productId}/images/upload-url`,
        method: 'POST',
        body: { contentType },
      }),
    }),

    confirmImage: builder.mutation<
      ApiResponse<Product>,
      { productId: string; data: ConfirmImageRequest }
    >({
      query: ({ productId, data }) => ({
        url: `/products/${productId}/images`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    updateImage: builder.mutation<
      ApiResponse<Product>,
      { productId: string; imageId: string; data: UpdateImageRequest }
    >({
      query: ({ productId, imageId, data }) => ({
        url: `/products/${productId}/images/${imageId}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    removeImage: builder.mutation<
      ApiResponse<Product>,
      { productId: string; imageId: string }
    >({
      query: ({ productId, imageId }) => ({
        url: `/products/${productId}/images/${imageId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    /* Los documentos se suben como las imagenes —permiso firmado, bytes
       directo a S3, confirmacion—, pero caen en la parte privada del bucket. */
    createDocumentUploadUrl: builder.mutation<
      ApiResponse<UploadTicket>,
      { productId: string; contentType: string }
    >({
      query: ({ productId, contentType }) => ({
        url: `/products/${productId}/documents/upload-url`,
        method: 'POST',
        body: { contentType },
      }),
    }),

    confirmDocument: builder.mutation<
      ApiResponse<Product>,
      { productId: string; data: ConfirmDocumentRequest }
    >({
      query: ({ productId, data }) => ({
        url: `/products/${productId}/documents`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    removeDocument: builder.mutation<
      ApiResponse<Product>,
      { productId: string; documentId: string }
    >({
      query: ({ productId, documentId }) => ({
        url: `/products/${productId}/documents/${documentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Product', id: productId },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    /* Mutacion y no consulta aunque sea un GET: el enlace caduca a los cinco
       minutos, y una cache que lo sirviera despues entregaria uno muerto. */
    getDocumentUrl: builder.mutation<
      ApiResponse<DocumentUrl>,
      { productId: string; documentId: string }
    >({
      query: ({ productId, documentId }) => ({
        url: `/products/${productId}/documents/${documentId}/url`,
        method: 'GET',
      }),
    }),

    /* El proveedor pide publicar. El backend comprueba antes que el producto
       este completo para su tipo, y si no responde 422 con lo que falta. */
    submitProductForReview: builder.mutation<ApiResponse<Product>, string>({
      query: (id) => ({ url: `/products/${id}/submit`, method: 'POST' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    /* Direccion tecnica decide. Solo el personal de Suminia tiene el permiso. */
    reviewProduct: builder.mutation<
      ApiResponse<Product>,
      { id: string; data: ReviewProductRequest }
    >({
      query: ({ id, data }) => ({
        url: `/products/${id}/review`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetProductMetricsQuery,
  useGetProductQuery,
  useGetPublicProductsQuery,
  useGetPublicProductQuery,
  useGetPublicCategoriesQuery,
  useGetCatalogFacetsQuery,
  useGetPublicDocumentUrlMutation,
  useGetFavoritesQuery,
  useSetFavoriteMutation,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useGetCategoriesQuery,
  useSearchCatalogMedicinesQuery,
  useSearchCatalogRegistrationsQuery,
  useLazySearchCatalogMedicinesQuery,
  useGetCatalogMedicineQuery,
  useLazyGetCatalogMedicineQuery,
  useGetMedicineOffersQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useAddPresentationMutation,
  useUpdatePresentationMutation,
  useRemovePresentationMutation,
  useCreateImageUploadUrlMutation,
  useConfirmImageMutation,
  useUpdateImageMutation,
  useRemoveImageMutation,
  useCreateDocumentUploadUrlMutation,
  useConfirmDocumentMutation,
  useRemoveDocumentMutation,
  useGetDocumentUrlMutation,
  useSubmitProductForReviewMutation,
  useReviewProductMutation,
} = productsApi;
