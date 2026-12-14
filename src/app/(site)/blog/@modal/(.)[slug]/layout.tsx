import type { ReactNode } from 'react';

import { ArticleDrawer, articlePath } from '@/modules/blog';

/* El panel lateral de un articulo abierto desde la lista del blog.

   `(.)[slug]` intercepta /blog/<articulo> cuando se navega dentro del sitio:
   la URL cambia a la del articulo, pero se pinta aqui, encima de la lista.
   Quien abre la direccion directamente o recarga recibe la pagina completa de
   /blog/[slug], con su 404 y su 301 reales.

   El panel vive en el layout y no en la pagina para que la carga no lo
   vuelva a montar: entra una vez y lo que cambia es su contenido. */
export default async function ArticleDrawerLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ArticleDrawer title='Artículo del blog' href={articlePath(slug)}>
      {children}
    </ArticleDrawer>
  );
}
