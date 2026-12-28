import { AuthRouteModal } from '@/modules/auth';

/* Intercepta /forgot-password cuando se llega desde la propia aplicacion y lo
   abre como modal. La pagina completa sigue en (main)/(suminia)/forgot-password. */
export default function ForgotPasswordModalPage() {
  return <AuthRouteModal view='forgot' />;
}
