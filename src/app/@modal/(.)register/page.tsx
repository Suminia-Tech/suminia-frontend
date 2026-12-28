import { AuthRouteModal } from '@/modules/auth';

/* Intercepta /register cuando se llega desde la propia aplicacion y lo abre
   como modal. La pagina completa sigue en (main)/(suminia)/register. */
export default async function RegisterModalPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  return <AuthRouteModal key={type} view='register' type={type} />;
}
