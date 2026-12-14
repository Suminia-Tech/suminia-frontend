'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import { PageHeader, Panel, PasswordField } from '@/shared/ui';

import { UserAccountTabs } from './UserAccountTabs';
import { STRONG_PASSWORD_HINT, isStrongPassword } from '@/shared/lib/validators';

import { useChangePasswordMutation } from '../api/authApi';

/* Cambio de contrasena de la propia cuenta.

   Se pide la actual porque el backend la exige: sin eso, una sesion abierta y
   desatendida bastaria para tomar la cuenta de forma permanente. */
const INITIAL = { currentPassword: '', newPassword: '', confirmPassword: '' };

interface SecurityScreenProps {
  /* La cuenta entro con la contrasena provisional del correo y no puede
     seguir hasta cambiarla. La misma pantalla, con otro encabezado. */
  forced?: boolean;
}

export const SecurityScreen = ({ forced = false }: SecurityScreenProps) => {
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const [changePassword, { isLoading }] = useChangePasswordMutation();

  const handleChange =
    (field: keyof typeof INITIAL) => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
      setGeneralError(null);
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const next: Record<string, string> = {};
    if (!form.currentPassword) next.currentPassword = 'Ingresa tu contraseña actual';
    if (!form.newPassword) next.newPassword = 'Ingresa la contraseña nueva';
    else if (!isStrongPassword(form.newPassword)) next.newPassword = STRONG_PASSWORD_HINT;
    if (form.newPassword !== form.confirmPassword)
      next.confirmPassword = 'Las contraseñas no coinciden';

    if (Object.keys(next).length > 0) return setErrors(next);

    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      }).unwrap();
      setForm(INITIAL);
      toast.success('Contraseña actualizada');
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setGeneralError(extractErrorMessage(error, 'No se pudo cambiar la contraseña.'));
      }
    }
  };

  return (
    <>
      <PageHeader
        title={forced ? 'Define tu contraseña' : 'Perfil y seguridad'}
        description={
          forced
            ? 'Ingresaste con la contraseña provisional enviada a tu correo. Para continuar, reemplázala por una contraseña propia.'
            : 'La contraseña de tu cuenta. Cambiarla no cierra la sesión en los demás dispositivos.'
        }
      />
      {/* Quien tiene que cambiar la contraseña provisional no puede irse a
          otra pestaña antes de hacerlo. */}
      {!forced && <UserAccountTabs active='security' />}

      <form onSubmit={handleSubmit} noValidate>
        <Panel
          narrow
          title='Cambiar la contraseña'
          description={
            forced
              ? 'En «Contraseña actual» ingresa la contraseña provisional del correo.'
              : 'Pedimos la actual para comprobar que eres tú quien la cambia.'
          }
          footer={
            <button type='submit' className='btn btn-primary' disabled={isLoading}>
              {isLoading ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          }
        >
          {generalError && <div className='alert alert-danger'>{generalError}</div>}

          <div className='form-grid'>
            {/* La actual ocupa su propia fila: no es parte del par que se
                escribe dos veces, y ponerla al lado invitaba a confundirlas. */}
            <div className='form-grid-full'>
              <label className='form-label' htmlFor='seguridad-actual'>
                Contraseña actual
              </label>
              <PasswordField
                id='seguridad-actual'
                value={form.currentPassword}
                onChange={handleChange('currentPassword')}
                autoComplete='current-password'
              />
              {errors.currentPassword && (
                <small className='text-danger'>{errors.currentPassword}</small>
              )}
            </div>

            <div>
              <label className='form-label' htmlFor='seguridad-nueva'>
                Contraseña nueva
              </label>
              <PasswordField
                id='seguridad-nueva'
                value={form.newPassword}
                onChange={handleChange('newPassword')}
                autoComplete='new-password'
              />
              {errors.newPassword ? (
                <small className='text-danger'>{errors.newPassword}</small>
              ) : (
                <small className='font-light'>{STRONG_PASSWORD_HINT}</small>
              )}
            </div>

            <div>
              <label className='form-label' htmlFor='seguridad-confirmar'>
                Confirmar contraseña nueva
              </label>
              <PasswordField
                id='seguridad-confirmar'
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                autoComplete='new-password'
              />
              {errors.confirmPassword && (
                <small className='text-danger'>{errors.confirmPassword}</small>
              )}
            </div>
          </div>
        </Panel>
      </form>
    </>
  );
};

export default SecurityScreen;
