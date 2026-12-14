import type { ReactNode } from 'react';

/* El blog con su ranura `modal`: ahi se abre el articulo en panel lateral
   cuando se llega a el desde la lista. Ver @modal/(.)[slug]. */
export default function BlogSectionLayout({
  children,
  modal,
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
