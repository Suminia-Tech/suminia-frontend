import type { Metadata } from 'next';

import HomeScreen from '@/app/_home/HomeScreen';
import { RegisterModal } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Registrarse',
  description: 'Registra tu empresa como comprador o proveedor en Suminia.',
};

/* Por su URL directa, el registro se abre como el modal que es, sobre la
   portada. Desde la aplicacion lo intercepta app/@modal/(.)register. */
export default function RegisterPage() {
  return (
    <>
      <HomeScreen />
      <RegisterModal standalone />
    </>
  );
}
