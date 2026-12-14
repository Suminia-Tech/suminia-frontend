import { env } from '../config/env';

/* Lectura de endpoints publicos desde el servidor de Next.

   Es la unica excepcion a "un solo camino de datos". RTK Query vive en el
   navegador, y hay paginas que tienen que llegar ya pintadas desde el
   servidor: el blog se lee sobre todo desde Google, y un buscador que recibe
   un esqueleto vacio no indexa nada. Para esas paginas existe esto, y solo
   para lo publico: sin token, sin escribir, solo GET.

   Nunca lanza. Si el backend no responde —por ejemplo durante el build, que
   intenta generar la pagina de antemano— devuelve status 0 y la pagina pinta
   su estado vacio; la revalidacion la completa en cuanto el backend vuelva. */

export interface PublicFetchResult<T> {
  /** 0 si no hubo respuesta. */
  status: number;
  data: T | null;
}

interface PublicFetchOptions {
  /** Segundos que Next reutiliza la respuesta. 0: siempre fresca. */
  revalidate?: number;
}

export const publicFetch = async <T>(
  path: string,
  { revalidate = 60 }: PublicFetchOptions = {},
): Promise<PublicFetchResult<T>> => {
  try {
    const response = await fetch(`${env.apiUrl}${path}`, {
      headers: { Accept: 'application/json' },
      ...(revalidate === 0 ? { cache: 'no-store' as const } : { next: { revalidate } }),
    });
    if (!response.ok) return { status: response.status, data: null };
    const body = (await response.json()) as { data?: T };
    return { status: response.status, data: body.data ?? null };
  } catch {
    return { status: 0, data: null };
  }
};
