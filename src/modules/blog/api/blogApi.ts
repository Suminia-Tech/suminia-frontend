import { baseApi } from '@/shared/api/baseApi';
import type { ApiResponse, PaginatedResponse, UploadTicket } from '@/shared/api/types';

import type {
  ArticleDetail,
  ArticleFilter,
  ArticleListItem,
  BlogEditor,
  BlogImage,
  BlogMeta,
  PublicArticleList,
  RenderedPreview,
  RevisionDetail,
  RevisionSummary,
  SaveArticleRequest,
} from '../model/blog.types';

/* El editor del blog. Lo usan el superusuario y el rol blog_editor.

   El guardado no invalida el articulo: la pantalla lleva su propia copia del
   borrador y es la fuente de verdad mientras se escribe. Si el guardado
   volviera a pedir el articulo, la respuesta llegaria con lo que habia hace
   un segundo y pisaria lo que se escribio mientras tanto. Solo se invalida la
   lista, para que al volver refleje el titulo y el estado. */
export const blogApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBlogMeta: builder.query<ApiResponse<BlogMeta>, void>({
      query: () => '/blog/meta',
    }),

    getArticles: builder.query<
      PaginatedResponse<ArticleListItem>,
      { status: ArticleFilter; q: string; page: number }
    >({
      query: ({ status, q, page }) => ({
        url: '/blog/articles',
        params: { status, page, ...(q ? { q } : {}) },
      }),
      providesTags: ['BlogArticle'],
    }),

    createArticle: builder.mutation<ApiResponse<ArticleDetail>, void>({
      query: () => ({ url: '/blog/articles', method: 'POST' }),
      invalidatesTags: ['BlogArticle'],
    }),

    /* Sin etiqueta: se pide una vez al abrir el editor, y despues solo a mano
       —al resolver un conflicto—, con refetch. */
    getArticle: builder.query<ApiResponse<ArticleDetail>, string>({
      query: (id) => `/blog/articles/${id}`,
    }),

    saveArticle: builder.mutation<ApiResponse<ArticleDetail>, SaveArticleRequest>({
      query: ({ id, ...body }) => ({ url: `/blog/articles/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['BlogArticle'],
    }),

    deleteArticle: builder.mutation<ApiResponse<{ id: string }>, string>({
      query: (id) => ({ url: `/blog/articles/${id}`, method: 'DELETE' }),
      invalidatesTags: ['BlogArticle'],
    }),

    publishArticle: builder.mutation<
      ApiResponse<ArticleDetail>,
      { id: string; publishAt: string | null }
    >({
      query: ({ id, publishAt }) => ({
        url: `/blog/articles/${id}/publish`,
        method: 'POST',
        body: publishAt ? { publishAt } : {},
      }),
      invalidatesTags: ['BlogArticle'],
    }),

    unpublishArticle: builder.mutation<ApiResponse<ArticleDetail>, string>({
      query: (id) => ({ url: `/blog/articles/${id}/unpublish`, method: 'POST' }),
      invalidatesTags: ['BlogArticle'],
    }),

    getRevisions: builder.query<ApiResponse<RevisionSummary[]>, string>({
      query: (id) => `/blog/articles/${id}/revisions`,
      keepUnusedDataFor: 0,
    }),

    getRevision: builder.query<ApiResponse<RevisionDetail>, { id: string; revisionId: string }>({
      query: ({ id, revisionId }) => `/blog/articles/${id}/revisions/${revisionId}`,
    }),

    createPreviewLink: builder.mutation<ApiResponse<{ token: string; url: string }>, string>({
      query: (id) => ({ url: `/blog/articles/${id}/preview-token`, method: 'POST' }),
    }),

    renderHtml: builder.mutation<ApiResponse<RenderedPreview>, string>({
      query: (html) => ({ url: '/blog/render', method: 'POST', body: { html } }),
    }),

    requestBlogImageUpload: builder.mutation<ApiResponse<UploadTicket>, string>({
      query: (contentType) => ({
        url: '/blog/images/upload-url',
        method: 'POST',
        body: { contentType },
      }),
    }),

    processBlogImage: builder.mutation<ApiResponse<BlogImage>, string>({
      query: (storageKey) => ({ url: '/blog/images', method: 'POST', body: { storageKey } }),
    }),

    /* --- Editores: solo el superusuario --- */

    getBlogEditors: builder.query<ApiResponse<BlogEditor[]>, void>({
      query: () => '/blog/editors',
      providesTags: ['BlogEditor'],
    }),

    createBlogEditor: builder.mutation<ApiResponse<BlogEditor>, { name: string; email: string }>({
      query: (body) => ({ url: '/blog/editors', method: 'POST', body }),
      invalidatesTags: ['BlogEditor'],
    }),

    setBlogEditorActive: builder.mutation<ApiResponse<BlogEditor>, { id: string; active: boolean }>(
      {
        query: ({ id, active }) => ({
          url: `/blog/editors/${id}`,
          method: 'PATCH',
          body: { active },
        }),
        invalidatesTags: ['BlogEditor'],
      },
    ),

    resendBlogEditorAccess: builder.mutation<ApiResponse<BlogEditor>, string>({
      query: (id) => ({ url: `/blog/editors/${id}/resend`, method: 'POST' }),
      invalidatesTags: ['BlogEditor'],
    }),

    /* Los ultimos publicados, para la portada. La portada se pinta en el
       navegador, de modo que esta lectura va por RTK Query y no por
       publicFetch, que es solo para las paginas que llegan pintadas. */
    getLatestBlogArticles: builder.query<ApiResponse<PublicArticleList>, number>({
      query: (limit) => ({ url: '/public/blog', params: { page: 1, limit } }),
      providesTags: ['BlogArticle'],
    }),
  }),
});

export const {
  useGetBlogMetaQuery,
  useGetArticlesQuery,
  useCreateArticleMutation,
  useGetArticleQuery,
  useSaveArticleMutation,
  useDeleteArticleMutation,
  usePublishArticleMutation,
  useUnpublishArticleMutation,
  useGetRevisionsQuery,
  useLazyGetRevisionQuery,
  useCreatePreviewLinkMutation,
  useRenderHtmlMutation,
  useRequestBlogImageUploadMutation,
  useProcessBlogImageMutation,
  useGetBlogEditorsQuery,
  useCreateBlogEditorMutation,
  useSetBlogEditorActiveMutation,
  useResendBlogEditorAccessMutation,
  useGetLatestBlogArticlesQuery,
} = blogApi;
