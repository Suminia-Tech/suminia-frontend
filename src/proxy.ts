import { NextResponse, type NextRequest } from 'next/server';

import { SESSION_HOME_COOKIE } from '@/shared/lib/sessionHint';

/* La raiz manda a cada quien a su area antes de pintar nada. Lo hacia
   HomeRedirect despues de hidratar, y entre medias se veia la portada sin
   sesion. HomeRedirect se queda como respaldo para quien inicie sesion ya
   dentro de la portada.

   Solo se aceptan las areas conocidas: la cookie la escribe el navegador y no
   se usa como destino arbitrario. */
const AREAS = new Set(['/supplier', '/admin', '/admin/blog']);

export function proxy(request: NextRequest) {
  const home = request.cookies.get(SESSION_HOME_COOKIE)?.value;
  if (home && AREAS.has(home)) {
    return NextResponse.redirect(new URL(home, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: '/',
};
