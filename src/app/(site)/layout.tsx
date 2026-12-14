import type { ReactNode } from 'react';

import Layout6 from '@/_template/Layout/Layout6';

/* El chasis del blog publico: el de la portada y la tienda, con su cabecera
   y su pie.

   Vive fuera de (main) a proposito. Todo lo que esta en (main) cuelga de un
   loading.tsx, y un loading envuelve la pagina en un Suspense: Next manda el
   esqueleto con estado 200 antes de que la pagina sepa si el articulo existe.
   Asi un articulo inexistente no respondia 404 y una direccion anterior no
   salia como 301, y las dos cosas las lee un buscador. Aqui no hay loading:
   la pagina responde con su estado real. No le pongas uno.

   `store-page` es el mismo contenedor que usa la tienda: quita el padding de
   arriba de la primera seccion para que el blog arranque a la misma distancia
   del menu que la portada y el catalogo. Al salir de (main) se habia quedado
   sin el, y la pagina empezaba con 70px de vacio bajo el menu. */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <Layout6 isCategories={true}>
      <div className='store-page'>{children}</div>
    </Layout6>
  );
}
