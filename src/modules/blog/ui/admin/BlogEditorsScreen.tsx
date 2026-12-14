'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, Users } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import { formatDate } from '@/shared/lib/dates';
import { ConfirmModal, PageHeader, Panel } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import {
  useCreateBlogEditorMutation,
  useGetBlogEditorsQuery,
  useResendBlogEditorAccessMutation,
  useSetBlogEditorActiveMutation,
} from '../../api/blogApi';
import type { BlogEditor } from '../../model/blog.types';
import { BlogTabs } from './BlogTabs';

/* Las cuentas de quien escribe en el blog. Solo el superusuario.

   No hay registro abierto: aqui se da nombre y correo, y el sistema envia
   una contraseña provisional que la persona tiene que cambiar al entrar. La
   cuenta solo ve el blog. */

const EMPTY = { name: '', email: '' };

export const BlogEditorsScreen = () => {
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const { data, isLoading, isError, error } = useGetBlogEditorsQuery(undefined, {
    skip: !hydrated,
  });
  const [createEditor, { isLoading: creating }] = useCreateBlogEditorMutation();
  const [setActive] = useSetBlogEditorActiveMutation();
  const [resend] = useResendBlogEditorAccessMutation();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [toDeactivate, setToDeactivate] = useState<BlogEditor | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const editors = data?.data ?? [];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Ingresa el nombre completo.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      next.email = 'Ingresa un correo electrónico válido.';
    if (Object.keys(next).length > 0) return setErrors(next);

    try {
      await createEditor({ name: form.name.trim(), email: form.email.trim() }).unwrap();
      toast.success('Cuenta creada. El acceso se envió por correo.');
      setForm(EMPTY);
      setErrors({});
    } catch (failure) {
      const fields = extractFieldErrors(failure);
      setErrors(
        Object.keys(fields).length > 0
          ? fields
          : { general: extractErrorMessage(failure, 'No fue posible crear la cuenta.') },
      );
    }
  };

  const changeActive = async (editor: BlogEditor, active: boolean) => {
    setBusyId(editor.id);
    try {
      await setActive({ id: editor.id, active }).unwrap();
      toast.success(active ? 'Cuenta activada.' : 'Cuenta desactivada.');
      setToDeactivate(null);
    } catch (failure) {
      toast.error(extractErrorMessage(failure, 'No fue posible actualizar la cuenta.'));
    } finally {
      setBusyId(null);
    }
  };

  const resendAccess = async (editor: BlogEditor) => {
    setBusyId(editor.id);
    try {
      await resend(editor.id).unwrap();
      toast.success(`Se envió una contraseña provisional nueva a ${editor.email}.`);
    } catch (failure) {
      toast.error(extractErrorMessage(failure, 'No fue posible reenviar el acceso.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title='Blog'
        description='Cuentas de quien escribe en el blog. Solo tienen acceso a los artículos.'
      />
      <BlogTabs active='editors' />

      {/* Formulario a la izquierda y lista a la derecha: el formulario son dos
          campos y a lo ancho de la pantalla dejaba media pagina vacia, y la
          lista debajo arrancaba pegada a el. */}
      <div className='blog-editors-layout'>
        <form onSubmit={(event) => void submit(event)} noValidate>
          <Panel
            title='Nuevo editor'
            description='Le enviamos por correo una contraseña provisional, que debe cambiar al ingresar.'
            footer={
              <button type='submit' className='btn btn-primary' disabled={creating}>
                {creating ? 'Creando...' : 'Crear cuenta'}
              </button>
            }
          >
            {errors.general && <div className='alert alert-danger'>{errors.general}</div>}
            <div className='form-grid'>
              <div>
                <label className='form-label' htmlFor='editor-name'>
                  Nombre completo
                </label>
                <input
                  id='editor-name'
                  className='form-control'
                  value={form.name}
                  maxLength={120}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, name: event.target.value }));
                    setErrors((current) => ({ ...current, name: undefined }));
                  }}
                />
                {errors.name && <small className='text-danger'>{errors.name}</small>}
              </div>
              <div>
                <label className='form-label' htmlFor='editor-email'>
                  Correo electrónico
                </label>
                <input
                  id='editor-email'
                  type='email'
                  className='form-control'
                  value={form.email}
                  maxLength={255}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, email: event.target.value }));
                    setErrors((current) => ({ ...current, email: undefined }));
                  }}
                />
                {errors.email && <small className='text-danger'>{errors.email}</small>}
              </div>
            </div>
          </Panel>
        </form>

        <div className='catalog-panel'>
          {!hydrated || isLoading ? (
            <div className='catalog-skeleton'>
              {Array.from({ length: 3 }).map((_, index) => (
                <div className='catalog-skeleton-row' key={index}>
                  <span className='sk sk-line' />
                  <span className='sk sk-short' />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className='catalog-empty'>
              <AlertCircle size={30} />
              <h5>No fue posible cargar los editores</h5>
              <p className='font-light'>
                {extractErrorMessage(error, 'Vuelve a intentarlo en un momento.')}
              </p>
            </div>
          ) : editors.length === 0 ? (
            <div className='catalog-empty'>
              <Users size={30} />
              <h5>Todavía no hay editores</h5>
              <p className='font-light'>Crea la primera cuenta con el formulario de arriba.</p>
            </div>
          ) : (
            <div className='catalog-table-scroll'>
              <table className='catalog-table'>
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Correo electrónico</th>
                    <th className='col-tight'>Creada</th>
                    <th className='col-status'>Estado</th>
                    <th className='col-tight' aria-label='Acciones' />
                  </tr>
                </thead>
                <tbody>
                  {editors.map((editor) => (
                    <tr key={editor.id}>
                      <td>
                        <strong>{editor.name}</strong>
                      </td>
                      <td className='font-light'>{editor.email}</td>
                      <td className='font-light text-nowrap'>{formatDate(editor.createdAt)}</td>
                      <td>
                        <span
                          className={`status-pill status-${editor.active ? 'success' : 'muted'}`}
                        >
                          {editor.active ? 'Activa' : 'Inactiva'}
                        </span>
                        {editor.active && editor.mustChangePassword && (
                          <small className='font-light d-block'>
                            Contraseña provisional sin cambiar
                          </small>
                        )}
                      </td>
                      <td className='text-nowrap'>
                        {editor.active ? (
                          <>
                            <button
                              type='button'
                              className='btn btn-outline-secondary btn-sm me-2'
                              disabled={busyId === editor.id}
                              onClick={() => void resendAccess(editor)}
                            >
                              Reenviar acceso
                            </button>
                            <button
                              type='button'
                              className='btn btn-outline-secondary btn-sm'
                              disabled={busyId === editor.id}
                              onClick={() => setToDeactivate(editor)}
                            >
                              Desactivar
                            </button>
                          </>
                        ) : (
                          <button
                            type='button'
                            className='btn btn-outline-secondary btn-sm'
                            disabled={busyId === editor.id}
                            onClick={() => void changeActive(editor, true)}
                          >
                            Activar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={toDeactivate !== null}
        onClose={() => setToDeactivate(null)}
        onConfirm={() => toDeactivate && void changeActive(toDeactivate, false)}
        title='Desactivar la cuenta'
        confirmLabel='Desactivar'
        loadingLabel='Desactivando...'
        isLoading={busyId !== null}
      >
        {toDeactivate?.name} pierde el acceso al blog de inmediato. Sus artículos se conservan y la
        cuenta se puede volver a activar.
      </ConfirmModal>
    </>
  );
};

export default BlogEditorsScreen;
