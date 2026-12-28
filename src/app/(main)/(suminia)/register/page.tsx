import type { Metadata } from 'next';

import HomeScreen from '@/app/_home/HomeScreen';
import { AuthRouteModal } from '@/modules/auth';

export const metadata: Metadata = {
  title: 'Registrarse',
  description: 'Registra tu empresa como comprador o proveedor en Suminia.',
};

/* Por su URL directa, el registro se abre como el modal que es, sobre la
   portada. Desde la aplicacion lo intercepta app/@modal/(.)register. */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  return (
    <>
      <HomeScreen />
      <AuthRouteModal view='register' type={type} standalone />
    </>
  );
}
