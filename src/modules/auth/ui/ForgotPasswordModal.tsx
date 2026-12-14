'use client';

import AuthRouteModal from './AuthRouteModal';
import ForgotPasswordSection from './ForgotPasswordSection';

/* Recuperar la contraseña como modal, desde app/@modal/(.)forgot-password: se
   llega desde el inicio de sesion, que tambien es un modal, y llevar a otra
   pantalla sacaba al usuario de la pagina en la que estaba. */
const ForgotPasswordModal = ({ standalone }: { standalone?: boolean }) => (
  <AuthRouteModal centered standalone={standalone}>
    {(volverAlAcceso) => <ForgotPasswordSection onLogin={volverAlAcceso} />}
  </AuthRouteModal>
);

export default ForgotPasswordModal;
