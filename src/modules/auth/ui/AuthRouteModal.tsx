'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { OrganizationType } from '../model/auth.types';
import { AuthModal } from './AuthModal';

/* La ventana de acceso abierta por su ruta: /register y /forgot-password. La
   montan las rutas interceptadas de app/@modal cuando se llega desde la
   aplicacion.

   Cerrar es volver atras: el modal es una entrada del historial, de modo que el
   boton de atras del navegador tambien lo cierra. Por su URL directa —la de un
   correo o un buscador— la pagina pinta la portada debajo y este mismo modal
   encima (`standalone`): ahi no hay atras dentro de la aplicacion, y cerrar
   lleva a la portada. */
interface AuthRouteModalProps {
  view: 'register' | 'forgot';
  /** El valor de ?type= en /register. */
  type?: string;
  standalone?: boolean;
}

const TYPES: Record<string, OrganizationType> = { buyer: 'BUYER', supplier: 'SUPPLIER' };

export const AuthRouteModal = ({ view, type, standalone }: AuthRouteModalProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  const close = () => {
    setOpen(false);
    if (standalone) router.replace('/');
    else router.back();
  };

  return (
    <AuthModal
      isOpen={open}
      initialView={view}
      initialType={type ? TYPES[type] : undefined}
      onClose={close}
      onEntered={() => setOpen(false)}
    />
  );
};

export default AuthRouteModal;
