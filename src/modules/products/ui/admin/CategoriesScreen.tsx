'use client';

import { useState, type FormEvent } from 'react';
import { Check, Edit2, Plus, Trash2, X } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import { ConfirmModal, PageHeader, SkeletonRows } from '@/shared/ui';

import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetCategoriesQuery,
  useUpdateCategoryMutation,
} from '../../api/productsApi';
import { PRODUCT_TYPE_LABEL, PRODUCT_TYPE_OPTIONS } from '../../lib/productTypes';
import type { ProductCategory, ProductType } from '../../model/product.types';

/* La taxonomia del catalogo, que hasta ahora solo se podia tocar metiendo filas
   en la base a mano.

   Se editan en linea y no en un modal: son tres campos y la lista entera cabe
   en pantalla, de modo que abrir una ventana encima para cambiar un nombre
   seria mas ceremonia que trabajo.

   El identificador se enseña siempre, aunque nadie lo escriba: de el cuelgan la
   URL con la que se filtra el catalogo y el archivo de la ilustracion que la
   portada busca —desinfeccion.svg para "desinfeccion"—, y sin verlo no hay
   forma de saber que archivo hace falta. */

interface Draft {
  name: string;
  description: string;
  slug: string;
  position: string;
  productType: ProductType;
}

const EMPTY: Draft = {
  name: '',
  description: '',
  slug: '',
  position: '',
  productType: 'HOSPITAL_SUPPLY',
};

const toDraft = (category: ProductCategory): Draft => ({
  name: category.name,
  description: category.description ?? '',
  slug: category.slug,
  position: String(category.position),
  productType: category.productType,
});

export const CategoriesScreen = () => {
  const { data, isLoading, isError, error } = useGetCategoriesQuery();
  const categories = data?.data ?? [];

  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [updateCategory, { isLoading: isSaving }] = useUpdateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isNew, setNew] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pendingDelete, setPendingDelete] = useState<ProductCategory | null>(null);

  const set = (field: keyof Draft) => (value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const cancel = () => {
    setEditingId(null);
    setNew(false);
    setDraft(EMPTY);
    setErrors({});
  };

  const startCreate = () => {
    setEditingId(null);
    setNew(true);
    setDraft(EMPTY);
    setErrors({});
  };

  const startEdit = (category: ProductCategory) => {
    setNew(false);
    setEditingId(category.id);
    setDraft(toDraft(category));
    setErrors({});
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    if (!draft.name.trim()) {
      return setErrors({ name: 'Escribe el nombre' });
    }

    try {
      if (editingId) {
        await updateCategory({
          id: editingId,
          data: {
            name: draft.name.trim(),
            /* Vacia se manda vacia: es como se quita. */
            description: draft.description.trim(),
            slug: draft.slug.trim() || undefined,
            position: draft.position ? Number(draft.position) : undefined,
            productType: draft.productType,
          },
        }).unwrap();
        toast.success('Categoría actualizada');
      } else {
        await createCategory({
          name: draft.name.trim(),
          description: draft.description.trim() || undefined,
          /* Vacio significa "derivalo del nombre", que es lo habitual. */
          slug: draft.slug.trim() || undefined,
          position: draft.position ? Number(draft.position) : undefined,
          productType: draft.productType,
        }).unwrap();
        toast.success('Categoría creada');
      }
      cancel();
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        toast.error(extractErrorMessage(err, 'No se pudo guardar la categoría.'));
      }
    }
  };

  const confirmRemove = async () => {
    if (!pendingDelete) return;

    try {
      await deleteCategory(pendingDelete.id).unwrap();
      toast.success('Categoría eliminada');
      setPendingDelete(null);
    } catch (err) {
      /* El backend explica por que no se puede —"tiene 5 productos, muevelos
         antes"— y ese mensaje es mas util que cualquiera que se escriba aqui. */
      toast.error(extractErrorMessage(err, 'No se pudo eliminar la categoría.'));
      setPendingDelete(null);
    }
  };

  /* Las celdas del formulario, no la fila: se usa igual para la categoria
     nueva y para la que se esta editando, que van en filas distintas. */
  const formCells = (
    <>
      <td>
        <input
          type='text'
          className='form-control'
          placeholder='Nombre'
          value={draft.name}
          onChange={(event) => set('name')(event.target.value)}
          autoFocus
        />
        {errors.name && <small className='text-danger'>{errors.name}</small>}
        {/* Lo que reune, para quien compra y para quien elige donde publicar. */}
        <input
          type='text'
          className='form-control mt-2'
          placeholder='Descripción: jeringas, catéteres, guantes'
          maxLength={200}
          value={draft.description}
          onChange={(event) => set('description')(event.target.value)}
        />
        {errors.description && <small className='text-danger'>{errors.description}</small>}
      </td>
      <td>
        <input
          type='text'
          className='form-control'
          placeholder='Se genera del nombre'
          value={draft.slug}
          onChange={(event) => set('slug')(event.target.value)}
        />
        {errors.slug && <small className='text-danger'>{errors.slug}</small>}
      </td>
      {/* La clasificacion sanitaria que se propone a un producto nuevo de esta
          categoria. El proveedor la puede cambiar: el tipo es del producto. */}
      <td>
        <select
          className='form-control'
          value={draft.productType}
          onChange={(event) => set('productType')(event.target.value)}
        >
          {PRODUCT_TYPE_OPTIONS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </td>
      <td className='num'>
        <input
          type='number'
          min='0'
          className='form-control'
          placeholder='Final'
          value={draft.position}
          onChange={(event) => set('position')(event.target.value)}
        />
      </td>
      <td className='num font-light'>—</td>
      <td className='actions'>
        <div className='row-actions'>
          <button type='submit' title='Guardar' disabled={isCreating || isSaving}>
            <Check size={15} />
          </button>
          <button type='button' title='Cancelar' onClick={cancel}>
            <X size={15} />
          </button>
        </div>
      </td>
    </>
  );

  return (
    <>
      {/* La cabecera compartida, la misma de las demas pantallas del panel.
          Tenia una propia con `box-head` y la descripcion suelta debajo del
          boton, de modo que arrancaba sangrada respecto a sus vecinas. */}
      <PageHeader
        title='Categorías'
        description='El vocabulario común del marketplace: las usan los proveedores para clasificar y los compradores para filtrar. El identificador va en la URL de la página de productos y el nombre del archivo de su ilustración.'
        action={
          !isNew &&
          !editingId && (
            <button
              type='button'
              className='btn btn-primary d-inline-flex align-items-center gap-2'
              onClick={startCreate}
            >
              <Plus size={16} />
              Nueva categoría
            </button>
          )
        }
      />

      <div>
        {isLoading ? (
          <SkeletonRows rows={6} />
        ) : isError ? (
          <div className='alert alert-danger'>
            {extractErrorMessage(error, 'No se pudieron cargar las categorías.')}
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className='catalog-panel'>
              <table className='catalog-table'>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Identificador</th>
                    <th title='La que se propone a un producto nuevo de esta categoría'>
                      Clasificación sanitaria sugerida
                    </th>
                    <th className='num'>Orden</th>
                    <th className='num'>Productos</th>
                    <th className='actions'></th>
                  </tr>
                </thead>
                <tbody>
                  {isNew && (
                    <tr className='category-form-row'>{formCells}</tr>
                  )}

                  {categories.map((category) =>
                    editingId === category.id ? (
                      <tr key={category.id} className='category-form-row'>
                        {formCells}
                      </tr>
                    ) : (
                      <tr key={category.id}>
                        <td>
                          <strong>{category.name}</strong>
                          {category.description && (
                            <small className='font-light d-block'>{category.description}</small>
                          )}
                        </td>
                        <td className='font-light'>
                          <code>{category.slug}</code>
                        </td>
                        <td className='font-light'>
                          {PRODUCT_TYPE_LABEL[category.productType]}
                        </td>
                        <td className='num font-light'>{category.position}</td>
                        <td className='num font-light'>{category.productCount}</td>
                        <td className='actions'>
                          <div className='row-actions'>
                            <button
                              type='button'
                              title='Editar'
                              onClick={() => startEdit(category)}
                            >
                              <Edit2 size={15} />
                            </button>
                            {/* Con productos dentro el backend lo rechaza. El
                                boton no se esconde: enterarse de por que no se
                                puede es mas util que no poder intentarlo. */}
                            <button
                              type='button'
                              title='Eliminar'
                              onClick={() => setPendingDelete(category)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </form>
        )}
      </div>

      <ConfirmModal
        isOpen={pendingDelete !== null}
        title='Eliminar categoría'
        confirmLabel='Eliminar'
        onConfirm={confirmRemove}
        onClose={() => setPendingDelete(null)}
      >
        {pendingDelete && (
          <>
            <p>
              Se elimina la categoría <strong>{pendingDelete.name}</strong>:
              dejará de aparecer al clasificar un producto y al filtrar.
            </p>
            {pendingDelete.productCount > 0 && (
              <p className='text-danger'>
                Tiene {pendingDelete.productCount}{' '}
                {pendingDelete.productCount === 1 ? 'producto' : 'productos'}.
                Hay que moverlos a otra categoría antes.
              </p>
            )}
          </>
        )}
      </ConfirmModal>
    </>
  );
};

export default CategoriesScreen;
