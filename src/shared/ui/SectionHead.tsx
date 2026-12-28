import type { ReactNode } from 'react';

/* La cabecera de una seccion del sitio publico: titulo, una frase y, a la
   derecha, lo que lleve la seccion. Los textos se marcan para que el recorrido
   de la portada no dibuje lineas detras de ellos. */
export const SectionHead = ({
  title,
  lead,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) => (
  <div className='site-section-head'>
    <div>
      <h2 data-journey-text>{title}</h2>
      {lead && (
        <p className='site-section-lead' data-journey-text>
          {lead}
        </p>
      )}
    </div>
    {children}
  </div>
);

export default SectionHead;
