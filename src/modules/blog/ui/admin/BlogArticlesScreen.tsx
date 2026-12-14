'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertCircle,
  Edit3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from 'react-feather';
import { toast } from 'react-toastify';

import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDate, formatDateTime } from '@/shared/lib/dates';
import { hasPermission } from '@/shared/lib/permissions';
import { ConfirmModal, PageHeader, Pagination } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import {
  useCreateArticleMutation,
  useDeleteArticleMutation,
  useGetArticlesQuery,
} from '../../api/blogApi';
import {
  ARTICLE_FILTERS,
  ARTICLE_STATUS_LABEL,
  ARTICLE_STATUS_TONE,
} from '../../lib/articleLabels';
import { isProvisionalSlug } from '../../lib/slugify';
import type { ArticleFilter, ArticleListItem } from '../../model/blog.types';
import { BlogTabs } from './BlogTabs';

/* Los articulos del blog: borradores, publicados y programados. Lo mas
   reciente arriba. */
export const BlogArticlesScreen = () => {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const hydrated = useAppSelector((state) => state.auth.hydrated);

  const [status, setStatus] = useState<ArticleFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(search);
  const [toDelete, setToDelete] = useState<ArticleListItem | null>(null);

  const { data, isLoading, isFetching, isError, error } = useGetArticlesQuery(
    { status, q, page },
    { skip: !hydrated },
  );
  const [createArticle, { isLoading: creating }] = useCreateArticleMutation();
  const [deleteArticle, { isLoading: deleting }] = useDeleteArticleMutation();

  const articles = data?.data.data ?? [];
  const meta = data?.data.meta;
  const canCreate = hasPermission(user, 'blog:create');
  const canDelete = hasPermission(user, 'blog:delete');

  const create = async () => {
    try {
      const { data: article } = await createArticle().unwrap();
      router.push(`/admin/blog/${article.id}`);
    } catch (failure) {
      toast.error(extractErrorMessage(failure, 'No fue posible crear el artículo.'));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteArticle(toDelete.id).unwrap();
      toast.success('Artículo eliminado.');
      setToDelete(null);
    } catch (failure) {
      toast.error(extractErrorMessage(failure, 'No fue posible eliminar el artículo.'));
    }
  };

  return (
    <div className='catalog-manager'>
      <PageHeader
        title='Blog'
        description='Artículos que Suminia publica en su sitio. Los cambios se guardan solos y no se ven en la web hasta publicarlos.'
        action={
          canCreate && (
            <button
              type='button'
              className='btn btn-primary btn-with-icon'
              onClick={() => void create()}
              disabled={creating}
            >
              <Plus size={16} />
              {creating ? 'Creando...' : 'Nuevo artículo'}
            </button>
          )
        }
      />

      <BlogTabs active='articles' />

      <div className={`catalog-panel${isFetching ? ' is-refreshing' : ''}`}>
        <div className='catalog-toolbar'>
          <div className='catalog-search'>
            <Search size={16} />
            <input
              type='search'
              placeholder='Buscar por título'
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className='catalog-toolbar-filters'>
            <select
              className='filter-select'
              aria-label='Estado'
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as ArticleFilter);
                setPage(1);
              }}
            >
              {ARTICLE_FILTERS.map((filter) => (
                <option key={filter.key} value={filter.key}>
                  {filter.key === 'all' ? 'Todos los estados' : filter.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!hydrated || isLoading ? (
          <div className='catalog-skeleton'>
            {Array.from({ length: 5 }).map((_, index) => (
              <div className='catalog-skeleton-row' key={index}>
                <span className='sk sk-thumb' />
                <span className='sk sk-line' />
                <span className='sk sk-short' />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className='catalog-empty'>
            <AlertCircle size={30} />
            <h5>No fue posible cargar los artículos</h5>
            <p className='font-light'>
              {extractErrorMessage(error, 'Vuelve a intentarlo en un momento.')}
            </p>
          </div>
        ) : articles.length === 0 ? (
          <div className='catalog-empty'>
            <FileText size={30} />
            <h5>
              {q || status !== 'all'
                ? 'No hay artículos con ese filtro'
                : 'Todavía no hay artículos'}
            </h5>
            <p className='font-light'>
              {q || status !== 'all'
                ? 'Prueba con otro estado o quita la búsqueda.'
                : 'Crea el primero con el botón Nuevo artículo.'}
            </p>
          </div>
        ) : (
          <>
            <div className='catalog-table-scroll'>
              <table className='catalog-table'>
                <thead>
                  <tr>
                    <th className='col-product'>Artículo</th>
                    <th>Categoría</th>
                    <th>Autor</th>
                    <th className='col-tight'>Publicación</th>
                    <th className='col-tight'>Actualizado</th>
                    <th className='col-status'>Estado</th>
                    <th className='col-tight' aria-label='Acciones' />
                  </tr>
                </thead>
                <tbody>
                  {articles.map((article) => (
                    <tr key={article.id}>
                      <td>
                        <Link href={`/admin/blog/${article.id}`} className='catalog-product'>
                          <span className='catalog-thumb'>
                            {article.coverUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element --
                                 imagen de S3 ya optimizada por el backend. */
                              <img src={article.coverUrl} alt='' />
                            ) : (
                              <ImageIcon size={16} />
                            )}
                          </span>
                          <span className='catalog-product-text'>
                            <strong>{article.title || 'Sin título'}</strong>
                            <small className='font-light'>
                              {isProvisionalSlug(article.slug)
                                ? 'Dirección pendiente'
                                : `/blog/${article.slug}`}
                            </small>
                          </span>
                        </Link>
                      </td>
                      <td>
                        {article.category ? <span className='chip'>{article.category}</span> : '—'}
                      </td>
                      <td className='font-light'>{article.authorName || '—'}</td>
                      {/* Fecha y hora: un programado sale a una hora concreta,
                          y dos articulos del mismo dia se distinguen por ella. */}
                      <td className='font-light text-nowrap'>
                        {article.status !== 'draft' && article.publishAt
                          ? formatDateTime(article.publishAt)
                          : '—'}
                      </td>
                      <td className='font-light text-nowrap'>{formatDate(article.updatedAt)}</td>
                      <td>
                        <span
                          className={`status-pill status-${ARTICLE_STATUS_TONE[article.status]}`}
                        >
                          {ARTICLE_STATUS_LABEL[article.status]}
                        </span>
                        {article.status !== 'draft' && article.hasUnpublishedChanges && (
                          <small className='font-light d-block'>Cambios sin publicar</small>
                        )}
                      </td>
                      <td>
                        <div className='row-actions'>
                          <Link
                            href={`/admin/blog/${article.id}`}
                            title='Editar'
                            aria-label='Editar'
                          >
                            <Edit3 size={15} />
                          </Link>
                          {article.status === 'published' && (
                            <a
                              href={`/blog/${article.slug}`}
                              target='_blank'
                              rel='noopener noreferrer'
                              title='Ver en la web'
                              aria-label='Ver en la web'
                            >
                              <ExternalLink size={15} />
                            </a>
                          )}
                          {canDelete && (
                            <button
                              type='button'
                              className='is-danger'
                              title='Eliminar'
                              aria-label='Eliminar'
                              onClick={() => setToDelete(article)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {meta && (
              <div className='catalog-panel-foot'>
                <Pagination meta={meta} onChange={setPage} label='artículos' />
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
        title='Eliminar el artículo'
        isLoading={deleting}
      >
        «{toDelete?.title || 'Sin título'}» se elimina con su borrador y sus versiones.
        {toDelete?.status !== 'draft' && ' Deja de verse en la web de inmediato.'}
      </ConfirmModal>
    </div>
  );
};

export default BlogArticlesScreen;
