'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { PasswordField } from '@/shared/ui';

import { useLoginMutation } from '../api/authApi';
import { getHomePath, getUserArea, type Area } from '../lib/area';
import { authLabels } from '../lib/labels';
import type { User } from '../model/auth.types';
import { AuthField } from './AuthField';

export interface LoginArrival {
  user: User;
  /** El area a la que se llega, o null si se queda en la tienda. */
  area: Extract<Area, 'supplier' | 'admin'> | null;
  navigate: () => void;
}

interface LoginFormProps {
  onForgot: () => void;
  onBusy: (busy: boolean) => void;
  onLoggedIn: (arrival: LoginArrival) => void;
}

export const LoginForm = ({ onForgot, onBusy, onLoggedIn }: LoginFormProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const [login, { isLoading }] = useLoginMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    onBusy(true);

    try {
      const session = await login({ email: email.trim(), password }).unwrap();
      // Descarta los avisos de intentos fallidos previos: sin esto quedan
      // flotando sobre una sesion ya iniciada y parece que el login fallo.
      toast.dismiss();
      const { user } = session.data;
      const destination = getHomePath(user);
      const area = getUserArea(user);
      onLoggedIn({
        user,
        area: destination !== pathname && (area === 'supplier' || area === 'admin') ? area : null,
        navigate: () => router.push(destination),
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo iniciar sesión'));
    } finally {
      onBusy(false);
    }
  };

  return (
    <form className='auth-form' onSubmit={submit}>
      <h2 id='auth-title'>Bienvenido a Suminia</h2>
      <p>Ingresa con el correo y la contraseña de tu cuenta.</p>
      <AuthField label='Correo electrónico' htmlFor='login-email'>
        <input
          id='login-email'
          type='email'
          name='email'
          autoComplete='username'
          value={email}
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
          }}
          required
        />
      </AuthField>
      <AuthField label='Contraseña' htmlFor='login-password'>
        <PasswordField
          id='login-password'
          autoComplete='current-password'
          value={password}
          invalid={Boolean(error)}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
        />
      </AuthField>
      <button type='button' className='site-link auth-forgot' onClick={onForgot}>
        {authLabels.forgotYourPassword}
      </button>
      {error && (
        <p className='site-field-error' role='alert'>
          {error}
        </p>
      )}
      <button type='submit' className='site-btn is-block' disabled={isLoading || !email || !password}>
        {isLoading ? authLabels.loggingIn : authLabels.login}
      </button>
    </form>
  );
};

export default LoginForm;
