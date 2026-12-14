/* Punto unico donde se leen las variables de entorno del cliente. Cualquier
   otro archivo que necesite la URL del backend importa de aqui, para que un
   cambio de nombre de variable no obligue a buscar por todo el proyecto. */

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001';

/* La direccion publica del sitio, para las URL canonicas, el mapa del sitio y
   lo que se comparte en redes. Se deduce de la API —api.suminia.io sirve a
   suminia.io, api-dev.suminia.io a dev.suminia.io— para no sumar otra
   variable al despliegue; NEXT_PUBLIC_SITE_URL la fija si eso deja de ser
   cierto. */
const deriveSiteUrl = (api: string): string => {
  try {
    const url = new URL(api);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return 'http://localhost:3000';
    }
    if (url.hostname.startsWith('api-')) {
      return `${url.protocol}//${url.hostname.slice('api-'.length)}`;
    }
    if (url.hostname.startsWith('api.')) {
      return `${url.protocol}//${url.hostname.slice('api.'.length)}`;
    }
  } catch {
    /* URL mal escrita: se usa la de produccion. */
  }
  return 'https://suminia.io';
};

export const env = {
  apiUrl,
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || deriveSiteUrl(apiUrl)).replace(/\/+$/, ''),
} as const;
