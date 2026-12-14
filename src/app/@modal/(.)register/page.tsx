import { RegisterModal } from '@/modules/auth';

/* Intercepta /register cuando se llega desde la propia aplicacion y lo abre
   como modal. La pagina completa sigue en (main)/(suminia)/register. */
export default function RegisterModalPage() {
  return <RegisterModal />;
}
