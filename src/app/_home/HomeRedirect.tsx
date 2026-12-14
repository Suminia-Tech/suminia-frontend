'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { getHomePath } from '@/modules/auth';
import { useAppSelector } from '@/store/hooks';

/* La raiz manda a cada quien a su area. Sin sesion se queda en la portada
   publica, que hoy sigue siendo la home de la plantilla.

   La redireccion de verdad la hace src/proxy.ts antes de servir la pagina,
   con la cookie de shared/lib/sessionHint. Esto queda para lo que el proxy no
   ve: iniciar sesion estando ya en la portada, o una sesion de antes de que
   existiera la cookie. */
const HomeRedirect = () => {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const hydrated = useAppSelector((state) => state.auth.hydrated);

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;

    const destination = getHomePath(user);
    if (destination !== '/') router.replace(destination);
  }, [hydrated, isAuthenticated, user, router]);

  return null;
};

export default HomeRedirect;
