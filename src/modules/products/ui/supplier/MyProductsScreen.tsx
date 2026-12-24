'use client';

import { useState } from 'react';
import {
  AlertCircle,
  Edit2,
  FileText,
  Image as ImageIcon,
  Layers,
  Package,
  PauseCircle,
  Plus,
  ChevronDown,
  ChevronUp,
  Search,
  Send,
  Trash2,
  Grid,
  X,
} from 'react-feather';
import { toast } from 'react-toastify';

import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { extractAllFieldMessages, extractErrorMessage } from '@/shared/lib/apiError';
import { canOperate, canPrepareCatalog } from '@/shared/lib/organizationAccess';
import { hasPermission } from '@/shared/lib/permissions';
import { ConfirmModal, PageHeader, Pagination } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import {
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useGetProductsQuery,
  useSubmitProductForReviewMutation,
  useUpdateProductMutation,
} from '../../api/productsApi';
import {
  PRODUCT_STATUS_LABEL,
  PRODUCT_STATUS_TONE,
  canSubmitForReview,
  formatPriceRange,
  saleUnitOf,
  getPrimaryImage,
  getTotalStock,
} from '../../lib/productLabels';
import { requiredDocuments } from '../../lib/productTypes';
import type { Product, ProductStatus, SortField } from '../../model/product.types';
import ProductDocumentsModal from './ProductDocumentsModal';
import ImportProductsModal from './ImportProductsModal';
import ProductFormModal, { type CloseReason } from './ProductFormModal';
import ProductImagesModal from './ProductImagesModal';
import ProductPresentationsModal from './ProductPresentationsModal';

const PAGE_SIZE = 15;

/* Catalogo propio del proveedor. El backend ya devuelve solo lo de su empresa
   —y a el si le muestra los borradores—, de modo que aqui no se filtra nada por
   pertenencia: los filtros de esta pantalla son de busqueda, no de permiso. */
export const MyProductsScreen = () => {
  const user = useAppSelector((state) => state.auth.user);
  const hydrated = useAppSelector((state) => state.auth.hydrated);

  const [editing, setEditing] = useState<Product | null>(null);
  const [isFormOpen, setFormOpen] = useState(false);
  /* El registro de un producto nuevo no se desmonta al cerrarlo: si se cerro a
     medias, al volver a abrirlo sigue donde iba. La version cambia la key y lo
     vacia, cuando se termino o se pidio empezar de nuevo. */
  const [draft, setDraft] = useState({ mounted: false, pending: false, version: 0 });
  const [isImportOpen, setImportOpen] = useState(false);
  const [imagesFor, setImagesFor] = useState<Product | null>(null);
  const [formatsFor, setFormatsFor] = useState<Product | null>(null);
  const [documentsFor, setDocumentsFor] = useState<Product | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [pendingSubmit, setPendingSubmit] = useState<Product | null>(null);
  /* Lo que el backend dijo que falta, para enseñarlo en el mismo dialogo en vez
     de en un aviso que se va solo: son varias cosas y hay que ir a corregirlas. */
  const [submitMissing, setSubmitMissing] = useState<string[]>([]);

  const [page, setPage] = useState(1);
  /* Solo los cinco campos que el backend admite en ALLOWED_SORT: pedirle otro
     responde 400. */
  const [sort, setSort] = useState<SortField>('updatedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<ProductStatus | ''>('');

  /* La busqueda se retrasa para no consultar en cada tecla; los desplegables
     no, porque un cambio de filtro es una sola decision. */
  const debouncedSearch = useDebouncedValue(search);

  /* Cualquier cambio de criterio vuelve a la primera pagina: quedarse en la
     cuatro tras filtrar suele dar una lista vacia que parece un error.

     Se hace en el manejador y no en un efecto: reaccionar al cambio con
     setState encadena un render de mas y deja un instante en el que la pagina
     y el filtro no concuerdan. */
  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeCategory = (value: string) => {
    setCategoryId(value);
    setPage(1);
  };

  const changeStatus = (value: ProductStatus | '') => {
    setStatus(value);
    setPage(1);
  };

  /* Pulsar la columna activa invierte el sentido; pulsar otra empieza por el
     que tiene sentido en ese campo: los textos de la A a la Z, y las fechas por
     lo mas reciente. */
  const changeSort = (field: SortField) => {
    if (field === sort) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(field);
      setSortDirection(field === 'createdAt' || field === 'updatedAt' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const sortableHeader = (label: string, field: SortField, extra = '') => (
    <th className={extra || undefined}>
      <button
        type='button'
        className={`th-sort${sort === field ? ' is-active' : ''}`}
        onClick={() => changeSort(field)}
      >
        {label}
        {sort === field &&
          (sortDirection === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />)}
      </button>
    </th>
  );

  const { data: categoriesData } = useGetCategoriesQuery(undefined, { skip: !hydrated });
  const categories = categoriesData?.data ?? [];

  const { data, isLoading, isFetching, isError, error } = useGetProductsQuery(
    {
      page,
      limit: PAGE_SIZE,
      sort,
      sortDirection,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(categoryId || status
        ? {
            filter: {
              ...(categoryId ? { categoryId } : {}),
              ...(status ? { status } : {}),
            },
          }
        : {}),
    },
    { skip: !hydrated },
  );
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [submitForReview, { isLoading: isSubmitting }] = useSubmitProductForReviewMutation();
  /* Suspender la venta: el producto sale de la tienda y conserva su
     historial. Para volver a venderlo se envia otra vez a revision. */
  const [updateProduct, { isLoading: isSuspending }] = useUpdateProductMutation();
  const [pendingSuspend, setPendingSuspend] = useState<Product | null>(null);
  const confirmSuspend = async () => {
    if (!pendingSuspend) return;
    try {
      await updateProduct({ id: pendingSuspend.id, data: { status: 'INACTIVE' } }).unwrap();
      toast.success('Venta del producto suspendida');
      setPendingSuspend(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'No se pudo suspender el producto.'));
    }
  };

  /* Una empresa pendiente de aprobacion ya prepara sus productos como
     borradores; enviarlos a revision espera la aprobacion. Es lo mismo que
     deciden los guards del backend, de modo que no se ofrece un 403. */
  const isOperational = canOperate(user?.organizationStatus);
  const isPending = user?.organizationStatus === 'PENDING';
  const canPrepare = canPrepareCatalog(user?.organizationStatus);
  const canCreate = hasPermission(user, 'product:create') && canPrepare;
  const canUpdate = hasPermission(user, 'product:update') && canPrepare;
  const canDelete = hasPermission(user, 'product:delete') && canPrepare;

  const openCreate = () => {
    setEditing(null);
    setDraft((current) => ({ ...current, mounted: true }));
    setFormOpen(true);
  };

  const closeCreate = (reason?: CloseReason) => {
    setFormOpen(false);
    setDraft((current) =>
      reason === 'pendiente'
        ? { ...current, pending: true }
        : { mounted: false, pending: false, version: current.version + 1 },
    );
  };

  const restartCreate = () =>
    setDraft((current) => ({ mounted: true, pending: false, version: current.version + 1 }));

  const openEdit = (product: Product) => {
    setEditing(product);
    setFormOpen(true);
  };

  const confirmRemove = async () => {
    if (!pendingDelete) return;

    try {
      await deleteProduct(pendingDelete.id).unwrap();
      toast.success('Producto retirado');
      setPendingDelete(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'No se pudo eliminar el producto.'));
    }
  };

  const openSubmit = (product: Product) => {
    setSubmitMissing([]);
    setPendingSubmit(product);
  };

  const confirmSubmit = async () => {
    if (!pendingSubmit) return;

    try {
      await submitForReview(pendingSubmit.id).unwrap();
      toast.success('Enviado a revisión de dirección técnica');
      setPendingSubmit(null);
    } catch (err) {
      const missing = extractAllFieldMessages(err);
      if (missing.length > 0) setSubmitMissing(missing);
      else toast.error(extractErrorMessage(err, 'No se pudo enviar a revisión.'));
    }
  };

  const products = data?.data.data ?? [];
  const meta = data?.data.meta;
  const hasFilters = Boolean(debouncedSearch || categoryId || status);

  /* Los modales se alimentan de la lista, no de una consulta aparte: asi lo que
     se acaba de cambiar aparece solo cuando RTK Query invalida el listado. */
  const fresh = (candidate: Product | null) =>
    candidate ? (products.find((item) => item.id === candidate.id) ?? candidate) : null;

  const imagesProduct = fresh(imagesFor);
  const formatsProduct = fresh(formatsFor);
  const documentsProduct = fresh(documentsFor);

  const activeFilters = [
    debouncedSearch && {
      key: 'search',
      label: 'Búsqueda',
      value: debouncedSearch,
      clear: () => changeSearch(''),
    },
    categoryId && {
      key: 'category',
      label: 'Categoría',
      value: categories.find((c) => c.id === categoryId)?.name ?? '',
      clear: () => changeCategory(''),
    },
    status && {
      key: 'status',
      label: 'Estado',
      value: PRODUCT_STATUS_LABEL[status],
      clear: () => changeStatus(''),
    },
  ].filter(Boolean) as { key: string; label: string; value: string; clear: () => void }[];

  const clearFilters = () => {
    setSearch('');
    setCategoryId('');
    setStatus('');
    setPage(1);
  };

  return (
    <div className='catalog-manager'>
      {/* La cabecera compartida en vez de una propia: es la misma pieza que
          usan las cinco pantallas de Mi cuenta, y antes esta titulaba con un
          `h3` y las otras con otra cosa. */}
      <PageHeader
        title='Mis productos'
        description='Gestiona tu portafolio, precios, inventario y documentación.'
        action={
          canCreate && (
            <>
              {/* Secundario y con el icono de hoja de calculo: es la otra forma
                  de dar de alta, la de quien trae decenas de productos, y al
                  lado del boton principal se distingue sin leer la etiqueta. */}
              <button
                type='button'
                className='btn btn-outline-secondary btn-with-icon'
                onClick={() => setImportOpen(true)}
              >
                <Grid size={16} />
                Importar desde Excel
              </button>
              <button
                type='button'
                className='btn btn-primary d-inline-flex align-items-center gap-2'
                onClick={openCreate}
              >
                <Plus size={16} />
                Registrar producto
              </button>
            </>
          )
        }
      />

      {isPending ? (
        <div className='alert alert-warning'>
          Tu empresa está pendiente de aprobación. Puedes crear tus productos como borradores
          desde ahora.
        </div>
      ) : (
        !isOperational && (
          <div className='alert alert-warning'>
            Tu empresa no está habilitada para gestionar productos en Suminia.
          </div>
        )
      )}

      {/* Un solo panel: barra de filtros, filtros activos y tabla. Antes la barra
          flotaba en su propia tarjeta y parecia un bloque sin relacion con lo
          que hay debajo, cuando es exactamente lo que lo gobierna. */}
      <div className={`catalog-panel${isFetching ? ' is-refreshing' : ''}`}>
        <div className='catalog-toolbar'>
          <div className='catalog-search'>
            <Search size={16} />
            <input
              type='search'
              placeholder='Buscar por nombre, marca o fabricante'
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
            />
          </div>

          <div className='catalog-toolbar-filters'>
            <select
              className='filter-select'
              aria-label='Categoría'
              value={categoryId}
              onChange={(event) => changeCategory(event.target.value)}
            >
              <option value=''>Categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              className='filter-select'
              aria-label='Estado'
              value={status}
              onChange={(event) => changeStatus(event.target.value as ProductStatus | '')}
            >
              <option value=''>Estado</option>
              {(Object.keys(PRODUCT_STATUS_LABEL) as ProductStatus[]).map((value) => (
                <option value={value} key={value}>
                  {PRODUCT_STATUS_LABEL[value]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Lo que se esta filtrando ahora, en alto. Un desplegable que ya eligio
            algo solo lo dice si lo miras; el chip ademas se quita de un clic, sin
            volver a abrir el menu del que salio. */}
        {activeFilters.length > 0 && (
          <div className='catalog-active-filters'>
            {activeFilters.map((filter) => (
              <button
                type='button'
                key={filter.key}
                className='filter-chip'
                onClick={filter.clear}
              >
                <span className='font-light'>{filter.label}:</span> {filter.value}
                <X size={13} />
              </button>
            ))}
            <button type='button' className='filter-clear' onClick={clearFilters}>
              Limpiar todo
            </button>
          </div>
        )}

        {!hydrated || isLoading ? (
          /* Esqueleto en vez de un "Cargando...": conserva el alto de la tabla,
             de modo que el contenido no salta cuando llega. */
          <div className='catalog-skeleton'>
            {Array.from({ length: 6 }).map((_, index) => (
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
            <h5>No se pudieron cargar tus productos</h5>
            <p className='font-light'>
              {extractErrorMessage(error, 'Vuelve a intentarlo en un momento.')}
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className='catalog-empty'>
            <Package size={30} />
            {hasFilters ? (
              <>
                <h5>Nada coincide con lo que buscas</h5>
                <p className='font-light'>Prueba con otro término o quita los filtros.</p>
                <button
                  type='button'
                  className='btn btn-outline-secondary'
                  onClick={clearFilters}
                >
                  Limpiar filtros
                </button>
              </>
            ) : (
              <>
                <h5>Comienza a construir tu portafolio</h5>
                <p className='font-light'>
                  Registra tus productos individualmente o importa múltiples referencias
                  desde Excel, y envíalos a revisión para comenzar a comercializarlos en
                  Suminia.
                </p>
                {canCreate && (
                  <div className='catalog-empty-actions'>
                    <button
                      type='button'
                      className='btn btn-outline-secondary btn-with-icon'
                      onClick={() => setImportOpen(true)}
                    >
                      <Grid size={16} />
                      Importar desde Excel
                    </button>
                    <button
                      type='button'
                      className='btn btn-primary d-inline-flex align-items-center gap-2'
                      onClick={openCreate}
                    >
                      <Plus size={16} />
                      Registrar producto
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <>
            <div className='catalog-table-scroll'>
              <table className='catalog-table is-wide'>
                <thead>
                  <tr>
                    {sortableHeader('Producto', 'name', 'col-product')}
                    <th className='col-category'>Categoría</th>
                    {/* Precio e inventario viven en las presentaciones, no en el
                        producto: el backend no puede ordenar por ellos sin
                        decidir antes cual de ellas manda. Cuantas presentaciones
                        tiene va en su columna, con su nombre arriba y el boton
                        para gestionarlas. */}
                    <th className='num col-price'>Precio</th>
                    <th className='num col-tight'>Inventario</th>
                    {sortableHeader('Estado', 'status', 'col-status')}
                    {/* Lo que se le carga a cada producto, una columna por cosa y
                        con su nombre arriba: juntos al final de la fila, como
                        iconos sueltos, no se sabia que eran ni donde estaba
                        cada uno. */}
                    {canUpdate && (
                      <>
                        <th className='text-center'>Presentaciones</th>
                        <th className='text-center'>Imágenes</th>
                        <th className='text-center'>Documentos</th>
                      </>
                    )}
                    {(canUpdate || canDelete) && <th className='actions'></th>}
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const image = getPrimaryImage(product);
                    const stock = getTotalStock(product);
                    const docsRequired = requiredDocuments(
                      product.type,
                      product.sanitaryRegistration,
                    );
                    const docsMissing = docsRequired.filter(
                      (type) => !product.documents.some((document) => document.type === type),
                    ).length;

                    return (
                      <tr key={product.id}>
                        <td>
                          <div className='catalog-product'>
                            <span className='catalog-thumb'>
                              {image ? (
                                /* eslint-disable-next-line @next/next/no-img-element --
                                   las imagenes viven en S3 y next/image exigiria
                                   declarar el dominio del bucket en la configuracion. */
                                <img src={image.url} alt={image.alt ?? product.name} />
                              ) : (
                                <ImageIcon size={16} />
                              )}
                            </span>
                            <span className='catalog-product-text'>
                              <strong>{product.name}</strong>
                              <small className='font-light'>
                                {product.brand ?? product.manufacturer ?? 'Sin marca'}
                                {product.reference && ` · Ref. ${product.reference}`}
                              </small>
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className='chip'>{product.categoryName ?? '—'}</span>
                        </td>
                        <td className='num'>
                          <strong>{formatPriceRange(product)}</strong>
                          {/* A que corresponde el precio: "/ kit". */}
                          {formatPriceRange(product) && saleUnitOf(product) && (
                            <span className='font-light'> / {saleUnitOf(product)}</span>
                          )}
                        </td>
                        <td className={`num${stock === 0 ? ' text-danger' : ' font-light'}`}>
                          {stock === 0 ? 'Agotado' : stock}
                        </td>
                        <td>
                          <span
                            className={`status-pill status-${PRODUCT_STATUS_TONE[product.status]}`}
                          >
                            {PRODUCT_STATUS_LABEL[product.status]}
                          </span>
                          {/* El motivo en la fila, no escondido en el formulario:
                              es lo primero que hay que leer de un producto
                              devuelto. */}
                          {product.status === 'REJECTED' && product.reviewNote && (
                            <small className='product-review-note' title={product.reviewNote}>
                              {product.reviewNote}
                            </small>
                          )}
                          {/* Con texto y bajo el estado, no como un icono mas
                              entre las acciones: es el paso que lleva el producto
                              al catalogo, y tiene que leerse como tal. */}
                          {canUpdate && isOperational && canSubmitForReview(product.status) && (
                            <button
                              type='button'
                              className='status-action'
                              onClick={() => openSubmit(product)}
                            >
                              <Send size={12} />
                              {product.status === 'INACTIVE'
                                ? 'Solicitar reactivación'
                                : 'Enviar a revisión'}
                            </button>
                          )}
                          {canUpdate && product.status === 'ACTIVE' && (
                            <button
                              type='button'
                              className='status-action is-muted'
                              onClick={() => setPendingSuspend(product)}
                            >
                              <PauseCircle size={12} />
                              Suspender venta
                            </button>
                          )}
                        </td>
                        {canUpdate && (
                          <>
                            <td className='text-center'>
                              <div className='row-actions'>
                                {/* El contador va dentro del boton: saber cuantas
                                    presentaciones, imagenes y documentos tiene
                                    cada producto es lo que dice cual esta a
                                    medio preparar. */}
                                <button
                                  type='button'
                                  title='Presentaciones'
                                  aria-label='Presentaciones'
                                  onClick={() => setFormatsFor(product)}
                                >
                                  <Layers size={15} />
                                  <span>{product.presentations.length}</span>
                                </button>
                              </div>
                            </td>
                            <td className='text-center'>
                              <div className='row-actions'>
                                <button
                                  type='button'
                                  title='Imágenes'
                                  aria-label='Imágenes'
                                  className={
                                    product.images.length === 0 ? 'is-empty' : undefined
                                  }
                                  onClick={() => setImagesFor(product)}
                                >
                                  <ImageIcon size={15} />
                                  <span>{product.images.length}</span>
                                </button>
                              </div>
                            </td>
                            <td className='text-center'>
                              <div className='row-actions'>
                                {/* En todo producto: aunque no se le exija
                                    ninguno, el registro sanitario y la ficha
                                    tecnica se adjuntan si existen. Donde se
                                    exigen, la cuenta es de lo exigido que ya
                                    tiene, y se marca mientras falte alguno;
                                    donde no, cuantos lleva. */}
                                <button
                                  type='button'
                                  title='Documentos técnicos y sanitarios'
                                  aria-label='Documentos'
                                  className={docsMissing > 0 ? 'is-empty' : undefined}
                                  onClick={() => setDocumentsFor(product)}
                                >
                                  <FileText size={15} />
                                  <span>
                                    {docsRequired.length > 0
                                      ? `${docsRequired.length - docsMissing}/${docsRequired.length}`
                                      : product.documents.length}
                                  </span>
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                        {(canUpdate || canDelete) && (
                          <td className='actions'>
                            <div className='row-actions'>
                              {canUpdate && (
                                <button
                                  type='button'
                                  title='Editar producto'
                                  aria-label='Editar producto'
                                  onClick={() => openEdit(product)}
                                >
                                  <Edit2 size={15} />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type='button'
                                  className='is-danger'
                                  title='Eliminar producto'
                                  aria-label='Eliminar producto'
                                  onClick={() => setPendingDelete(product)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {meta && (
              <div className='catalog-panel-foot'>
                <Pagination meta={meta} onChange={setPage} label='productos' />
              </div>
            )}
          </>
        )}
      </div>

      {/* Montado solo mientras esta abierto: cada apertura empieza de cero, sin
          el archivo ni el resultado de la importacion anterior. */}
      {isImportOpen && (
        <ImportProductsModal isOpen={isImportOpen} onClose={() => setImportOpen(false)} />
      )}

      {isFormOpen && editing && (
        /* La key remonta el formulario al cambiar de producto: su estado se
           calcula al montar, y sin ella "editar" reutilizaria los campos del
           producto anterior. */
        <ProductFormModal
          key={editing.id}
          isOpen={isFormOpen}
          product={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      {draft.mounted && (
        <ProductFormModal
          key={`nuevo-${draft.version}`}
          isOpen={isFormOpen && !editing}
          product={null}
          resumed={draft.pending}
          onRestart={restartCreate}
          onClose={closeCreate}
        />
      )}

      {formatsProduct && (
        <ProductPresentationsModal
          isOpen={Boolean(formatsProduct)}
          product={formatsProduct}
          onClose={() => setFormatsFor(null)}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          isOpen={Boolean(pendingDelete)}
          onClose={() => setPendingDelete(null)}
          onConfirm={confirmRemove}
          isLoading={isDeleting}
          title='¿Eliminar este producto?'
          confirmLabel='Sí, eliminar'
        >
          <p className='mb-1'>
            <strong>{pendingDelete.name}</strong>
          </p>
          <p className='mb-0'>
            Se retira junto con sus {pendingDelete.presentations.length}{' '}
            {pendingDelete.presentations.length === 1 ? 'presentación' : 'presentaciones'}
            {pendingDelete.images.length > 0 &&
              ` y sus ${pendingDelete.images.length} ${
                pendingDelete.images.length === 1 ? 'imagen' : 'imágenes'
              }`}
            . Los pedidos que ya lo incluyan lo conservan.
          </p>
        </ConfirmModal>
      )}

      {pendingSuspend && (
        <ConfirmModal
          isOpen={Boolean(pendingSuspend)}
          onClose={() => setPendingSuspend(null)}
          onConfirm={confirmSuspend}
          isLoading={isSuspending}
          title='¿Suspender la venta de este producto?'
          confirmLabel='Sí, suspender'
          loadingLabel='Suspendiendo...'
        >
          <p className='mb-1'>
            <strong>{pendingSuspend.name}</strong>
          </p>
          <p className='mb-0'>
            Deja de mostrarse a los compradores y no recibe nuevos pedidos. Conserva su
            información y su historial. Para volver a venderlo, solicita su reactivación y
            Suminia lo revisará de nuevo.
          </p>
        </ConfirmModal>
      )}

      {pendingSubmit && (
        <ConfirmModal
          isOpen={Boolean(pendingSubmit)}
          onClose={() => setPendingSubmit(null)}
          onConfirm={confirmSubmit}
          isLoading={isSubmitting}
          title='¿Enviar a revisión?'
          confirmLabel='Sí, enviar'
          loadingLabel='Enviando...'
          tone='primary'
        >
          <p className='mb-1'>
            <strong>{pendingSubmit.name}</strong>
          </p>
          <p className={submitMissing.length > 0 ? 'mb-2' : 'mb-0'}>
            Dirección técnica revisa el producto y sus documentos. Aparecerá como
            &quot;Publicado&quot; cuando lo apruebe; mientras tanto no se muestra a los
            compradores.
          </p>
          {submitMissing.length > 0 && (
            <div className='alert alert-danger text-start mb-0'>
              Antes de enviarlo falta:
              <ul className='missing-list'>
                {submitMissing.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}
        </ConfirmModal>
      )}

      {documentsProduct && (
        <ProductDocumentsModal
          isOpen={Boolean(documentsProduct)}
          product={documentsProduct}
          onClose={() => setDocumentsFor(null)}
        />
      )}

      {imagesProduct && (
        <ProductImagesModal
          isOpen={Boolean(imagesProduct)}
          product={imagesProduct}
          onClose={() => setImagesFor(null)}
        />
      )}
    </div>
  );
};
