'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Modal, ModalBody, ModalHeader } from 'reactstrap';

import { OPENLOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { useAppDispatch } from '@/store/hooks';

/* Una pantalla de acceso —registro, recuperar la contraseña— abierta como
   modal sobre la pagina en la que se estaba, igual que el inicio de sesion.
   La montan las rutas interceptadas de app/@modal cuando se llega desde la
   aplicacion.

   Cerrar es volver atras: el modal es una entrada del historial, de modo que
   el boton de atras del navegador tambien lo cierra. Volver al acceso cierra
   este modal y abre el de inicio de sesion.

   Por su URL directa —la de un correo o un buscador— la pagina pinta la
   portada debajo y este mismo modal encima (`standalone`). Ahi no hay atras
   dentro de la aplicacion, y cerrar lleva a la portada. */
interface AuthRouteModalProps {
  className?: string;
  size?: 'lg' | 'xl';
  centered?: boolean;
  standalone?: boolean;
  children: (volverAlAcceso: () => void) => ReactNode;
}

const AuthRouteModal = ({ className, size, centered, standalone, children }: AuthRouteModalProps) => {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const cerrar = () => (standalone ? router.replace('/') : router.back());
  const volverAlAcceso = () => {
    cerrar();
    dispatch(OPENLOGINMODAL());
  };

  return (
    <Modal
      className={className ? `login-modal ${className}` : 'login-modal'}
      isOpen
      toggle={cerrar}
      size={size}
      centered={centered}
    >
      <ModalHeader toggle={cerrar}></ModalHeader>
      <ModalBody>{children(volverAlAcceso)}</ModalBody>
    </Modal>
  );
};

export default AuthRouteModal;
