'use client';

import AuthRouteModal from './AuthRouteModal';
import RegisterSection from './RegisterSection';

/* El registro como modal, desde app/@modal/(.)register.

   Sin `centered`: el formulario es casi tan alto como la ventana, y centrado
   se recortaba por arriba, con el titulo fuera de la vista. */
const RegisterModal = ({ standalone }: { standalone?: boolean }) => (
  <AuthRouteModal className='register-modal' size='xl' standalone={standalone}>
    {(volverAlAcceso) => <RegisterSection onLogin={volverAlAcceso} />}
  </AuthRouteModal>
);

export default RegisterModal;
