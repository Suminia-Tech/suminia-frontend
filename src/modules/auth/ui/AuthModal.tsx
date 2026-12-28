'use client';

import { useState, useTransition } from 'react';
import { toast } from 'react-toastify';

import { LoadingOverlay } from '@/shared/ui';

import { authLabels } from '../lib/labels';
import { SESSION_FEEDBACK_MS } from '../lib/session';
import type { OrganizationType } from '../model/auth.types';
import { AuthDialog, type AuthView } from './AuthDialog';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm, type LoginArrival } from './LoginForm';
import { RegisterForm } from './RegisterForm';

/* La ventana de acceso con sus tres vistas y lo que pasa al entrar.

   La montan dos sitios: `LoginModal`, que se abre desde cualquier boton de
   "Iniciar sesión", y `AuthRouteModal`, para /register y /forgot-password. */

interface AuthModalProps {
  isOpen: boolean;
  initialView: AuthView;
  initialType?: OrganizationType;
  onClose: () => void;
  /** Al entrar, en lugar de `onClose`: por ruta, cerrar es volver atras, y eso
      desharia la navegacion al area. */
  onEntered?: () => void;
}

export const AuthModal = ({
  isOpen,
  initialView,
  initialType,
  onClose,
  onEntered = onClose,
}: AuthModalProps) => {
  const [view, setView] = useState<AuthView>(initialView);
  /* Cada vez que se abre vuelve a la vista que le pidieron. Se ajusta en el
     render, y no en un efecto, para no pintar primero la anterior. */
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setView(initialView);
  }

  const [checking, setChecking] = useState(false);
  const [arrival, setArrival] = useState<LoginArrival | null>(null);
  /* El velo no se levanta cuando responde el servidor sino cuando ya hay algo
     que mirar. Al proveedor y al administrador los lleva a su area, y esa
     navegacion tarda: `useTransition` avisa de cuando termina. El comprador se
     queda en la tienda, y sin el minimo el velo seria un destello. */
  const [entering, setEntering] = useState(false);
  const [navigating, startTransition] = useTransition();

  const enter = (next: LoginArrival) => {
    setArrival(next);
    setEntering(true);
    onEntered();
    startTransition(next.navigate);

    /* El saludo sale al retirarse el velo, no debajo de el. Se confirma siempre:
       si el comprador entra desde la propia portada la pagina no cambia, y sin
       esto la unica señal seria el nombre en la esquina. El temporizador no se
       cancela al desmontar: por ruta, la ventana desaparece al navegar y el
       saludo tiene que salir igual. */
    setTimeout(() => {
      setEntering(false);
      toast.success(`${authLabels.welcomeBack}, ${next.user.name.split(' ')[0]}`, {
        toastId: 'login-ok',
      });
    }, SESSION_FEEDBACK_MS);
  };

  const showLogin = () => setView('login');

  return (
    <>
      <LoadingOverlay
        isOpen={checking || entering || navigating}
        variant={arrival?.area === 'admin' ? 'summary' : 'dashboard'}
        skeleton={!checking && arrival?.area ? 'shell' : 'none'}
      />
      <AuthDialog isOpen={isOpen} view={view} onView={setView} onClose={onClose}>
        {view === 'login' && (
          <LoginForm onForgot={() => setView('forgot')} onBusy={setChecking} onLoggedIn={enter} />
        )}
        {view === 'register' && <RegisterForm initialType={initialType} onLogin={showLogin} />}
        {view === 'forgot' && <ForgotPasswordForm onLogin={showLogin} />}
      </AuthDialog>
    </>
  );
};

export default AuthModal;
