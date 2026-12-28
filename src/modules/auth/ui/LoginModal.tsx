'use client';

import { CLOSELOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { AuthModal } from './AuthModal';

/* La ventana de acceso que se abre desde cualquier parte con OPENLOGINMODAL. La
   monta app/providers.tsx una sola vez. */
const LoginModal = () => {
  const dispatch = useAppDispatch();
  const { loginModal } = useAppSelector((state) => state.ModalReducer);

  return (
    <AuthModal
      isOpen={loginModal}
      initialView='login'
      onClose={() => dispatch(CLOSELOGINMODAL())}
    />
  );
};

export default LoginModal;
