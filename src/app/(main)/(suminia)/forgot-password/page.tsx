import type { Metadata } from 'next';

import HomeScreen from '@/app/_home/HomeScreen';
import { AuthRouteModal } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Olvidé mi contraseña',
  description: 'Solicita un enlace para restablecer la contraseña de tu cuenta.',
};

/* Por su URL directa, sobre la portada, como el modal que se abre desde el
   inicio de sesion. Ver la pagina de registro. */
export default function ForgotPasswordPage() {
  return (
    <>
      <HomeScreen />
      <AuthRouteModal view='forgot' standalone />
    </>
  );
}
