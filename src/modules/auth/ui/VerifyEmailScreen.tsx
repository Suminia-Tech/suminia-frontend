'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { OPENLOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { SiteIcon } from '@/shared/ui';
import { useAppDispatch } from '@/store/hooks';

import { useResendVerificationMutation, useVerifyEmailMutation } from '../api/authApi';
import { AuthField } from './AuthField';

/* Destino del enlace que envia el backend al registrarse:
   {FRONTEND_URL}/verify-email?token=<token>

   El token vive 2 horas y es de un solo uso, de modo que hay dos formas
   habituales de llegar aqui con un fallo: el enlace caduco, o ya se uso. En
   ambos casos se ofrece reenviar el correo, que es la unica salida para una
   cuenta que aun no puede iniciar sesion. */

type Status = 'verifying' | 'success' | 'error' | 'missing-token';

export const VerifyEmailScreen = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const token = searchParams.get('token');

  const [verifyEmail] = useVerifyEmailMutation();
  const [resendVerification, { isLoading: isResending }] = useResendVerificationMutation();

  const [status, setStatus] = useState<Status>(token ? 'verifying' : 'missing-token');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [resendMessage, setResendMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Evita una segunda llamada en el remontaje del modo estricto de React: el
  // token es de un solo uso y el segundo intento fallaria sobre uno ya valido.
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;

    verifyEmail(token)
      .unwrap()
      .then(() => setStatus('success'))
      .catch((error: unknown) => {
        setErrorMessage(extractErrorMessage(error, 'No se pudo verificar el correo'));
        setStatus('error');
      });
  }, [token, verifyEmail]);

  const handleResend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResendMessage(null);

    try {
      await resendVerification(email).unwrap();
      setResendMessage({
        type: 'ok',
        text: 'Te enviamos un correo nuevo. Revisa tu bandeja de entrada.',
      });
    } catch (error) {
      setResendMessage({
        type: 'error',
        text: extractErrorMessage(error, 'No se pudo reenviar el correo'),
      });
    }
  };

  return (
    <div className='site-ui site-width auth-page'>
      <div className='auth-form' aria-live='polite'>
        {status === 'verifying' && (
          <>
            <h1>Verificando tu correo</h1>
            <p>El proceso tarda unos segundos.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <span className='site-dialog-orb is-done'>
              <SiteIcon name='check' />
            </span>
            <h1>Correo verificado</h1>
            <p>Tu cuenta está activa. Inicia sesión para continuar.</p>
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

        {(status === 'error' || status === 'missing-token') && (
          <>
            <h1>No fue posible verificar el correo</h1>
            <p>
              {status === 'missing-token'
                ? 'El enlace está incompleto. Ábrelo de nuevo desde el correo que recibiste.'
                : errorMessage}
            </p>
            <p>El enlace caduca en 2 horas. Escribe tu correo para recibir uno nuevo.</p>
            <form onSubmit={handleResend}>
              <AuthField label='Correo electrónico' htmlFor='verify-email'>
                <input
                  id='verify-email'
                  type='email'
                  autoComplete='username'
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </AuthField>
              {resendMessage && (
                <p className={resendMessage.type === 'ok' ? 'site-field-hint' : 'site-field-error'}>
                  {resendMessage.text}
                </p>
              )}
              <button type='submit' className='site-btn is-block' disabled={isResending}>
                {isResending ? 'Enviando...' : 'Reenviar correo de verificación'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailScreen;
