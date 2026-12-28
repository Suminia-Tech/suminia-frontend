'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';

import { OPENLOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { STRONG_PASSWORD_HINT } from '@/shared/lib/validators';
import { PasswordField, SiteIcon } from '@/shared/ui';
import { useAppDispatch } from '@/store/hooks';

import { useResetPasswordMutation, useValidateResetTokenMutation } from '../api/authApi';
import { validatePasswordFields } from '../lib/passwordForm';
import { AuthField } from './AuthField';

/* Destino del enlace que envia el backend al pedir un restablecimiento:
   {FRONTEND_URL}/reset-password?token=<token>

   El token se valida al entrar para no pedir una contrasena nueva si ya caduco
   o se uso, que serian dos minutos perdidos antes de un error. */

type Status = 'validating' | 'ready' | 'done' | 'invalid';

export const ResetPasswordScreen = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const token = searchParams.get('token');

  const [validateResetToken] = useValidateResetTokenMutation();
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const [status, setStatus] = useState<Status>(token ? 'validating' : 'invalid');
  const [errorMessage, setErrorMessage] = useState<string | null>(
    token ? null : 'El enlace está incompleto. Ábrelo de nuevo desde el correo que recibiste.',
  );
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    if (!token) return;

    validateResetToken(token)
      .unwrap()
      .then(() => setStatus('ready'))
      .catch((error: unknown) => {
        setErrorMessage(extractErrorMessage(error, 'El enlace no es válido o ya caducó.'));
        setStatus('invalid');
      });
  }, [token, validateResetToken]);

  const handleChange =
    (field: 'password' | 'confirmPassword') => (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;

    const nextErrors = validatePasswordFields(form);
    if (Object.keys(nextErrors).length > 0) return setErrors(nextErrors);

    try {
      await resetPassword({ token, password: form.password }).unwrap();
      setStatus('done');
    } catch (error) {
      setErrorMessage(extractErrorMessage(error, 'No se pudo restablecer la contraseña.'));
      setStatus('invalid');
    }
  };

  return (
    <div className='site-ui site-width auth-page'>
      <div className='auth-form' aria-live='polite'>
        {status === 'validating' && (
          <>
            <h1>Comprobando el enlace</h1>
            <p>El proceso tarda unos segundos.</p>
          </>
        )}

        {status === 'ready' && (
          <>
            <h1>Nueva contraseña</h1>
            <form onSubmit={handleSubmit} noValidate>
              <AuthField
                label='Contraseña'
                htmlFor='reset-password'
                error={errors.password}
                hint={`${STRONG_PASSWORD_HINT}.`}
              >
                <PasswordField
                  id='reset-password'
                  autoComplete='new-password'
                  value={form.password}
                  onChange={handleChange('password')}
                  invalid={Boolean(errors.password)}
                />
              </AuthField>
              <AuthField
                label='Confirmar contraseña'
                htmlFor='reset-confirm'
                error={errors.confirmPassword}
              >
                <PasswordField
                  id='reset-confirm'
                  autoComplete='new-password'
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  invalid={Boolean(errors.confirmPassword)}
                />
              </AuthField>
              <button type='submit' className='site-btn is-block' disabled={isLoading}>
                {isLoading ? 'Guardando...' : 'Restablecer contraseña'}
              </button>
            </form>
          </>
        )}

        {status === 'done' && (
          <>
            <span className='site-dialog-orb is-done'>
              <SiteIcon name='check' />
            </span>
            <h1>Contraseña actualizada</h1>
            <p>Inicia sesión con tu nueva contraseña.</p>
            <button
              type='button'
              className='site-btn is-block'
              onClick={() => {
                router.push('/');
                dispatch(OPENLOGINMODAL());
              }}
            >
              Iniciar sesión
            </button>
          </>
        )}

        {status === 'invalid' && (
          <>
            <h1>Enlace no válido</h1>
            <p>{errorMessage}</p>
            <p>El enlace enviado a tu correo caduca en 2 horas. Solicita uno nuevo.</p>
            <button
              type='button'
              className='site-btn is-block'
              onClick={() => router.push('/forgot-password')}
            >
              Solicitar otro enlace
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordScreen;
