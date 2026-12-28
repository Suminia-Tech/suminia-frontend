'use client';

import { useState, type FormEvent } from 'react';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { isEmail } from '@/shared/lib/validators';
import { SiteIcon } from '@/shared/ui';

import { useForgotPasswordMutation } from '../api/authApi';
import { authLabels } from '../lib/labels';
import { AuthField } from './AuthField';

export const ForgotPasswordForm = ({ onLogin }: { onLogin: () => void }) => {
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!email.trim()) return setError('Ingresa tu correo electrónico');
    if (!isEmail(email.trim())) return setError('El correo no tiene un formato válido');

    try {
      await forgotPassword(email.trim()).unwrap();
      setSentTo(email.trim());
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo enviar el correo. Intenta de nuevo.'));
    }
  };

  if (sentTo) {
    return (
      <div className='auth-form' role='status'>
        <span className='site-dialog-orb is-done'>
          <SiteIcon name='mail' />
        </span>
        <h2 id='auth-title'>Revisa tu correo</h2>
        <p>
          Si <strong>{sentTo}</strong> corresponde a una cuenta, te enviamos un enlace para restablecer
          la contraseña. El enlace caduca en 2 horas.
        </p>
        <button type='button' className='site-btn is-block' onClick={onLogin}>
          {authLabels.backToLogin}
        </button>
      </div>
    );
  }

  return (
    <form className='auth-form' onSubmit={submit} noValidate>
      <button type='button' className='site-link auth-back' onClick={onLogin}>
        <SiteIcon name='back' />
        {authLabels.backToLogin}
      </button>
      <h2 id='auth-title'>Restablecer la contraseña</h2>
      <p>Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>
      <AuthField label='Correo electrónico' htmlFor='forgot-email' error={error ?? undefined}>
        <input
          id='forgot-email'
          type='email'
          name='email'
          autoComplete='username'
          value={email}
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
          }}
        />
      </AuthField>
      <button type='submit' className='site-btn is-block' disabled={isLoading}>
        {isLoading ? authLabels.sending : 'Enviar enlace'}
      </button>
    </form>
  );
};

export default ForgotPasswordForm;
