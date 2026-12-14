import type { ReactNode } from 'react';

/* La caja blanca en la que va el contenido de una pantalla de panel.

   Antes no habia ninguna: los campos y las listas flotaban sueltos sobre el
   gris del area, separados solo por titulos. Un formulario asi no tiene donde
   empezar ni donde acabar, y con los campos en blanco sobre un fondo gris lo
   que se ve son cajas sueltas en vez de un bloque.

   El panel agrupa, y al agrupar permite lo demas: que el boton de guardar viva
   al pie del bloque que guarda —en vez de suelto debajo del ultimo campo—, y
   que una pantalla con varios asuntos los separe sin inventarse un titulo cada
   vez.

   `footer` existe para eso: lo que se pone ahi se alinea a la derecha sobre una
   linea, que es donde se busca el boton de guardar de un formulario. */

interface PanelProps {
  /* Para llegar al panel con un enlace: /pagina#id. */
  id?: string;
  title?: string;
  description?: string;
  /** Antes del titulo, en una pastilla con el color del tema: identifica el
      bloque cuando la pantalla avanza por pasos. */
  icon?: ReactNode;
  /** A la derecha del titulo del panel: una accion secundaria o un estado. */
  aside?: ReactNode;
  footer?: ReactNode;
  /** Formularios: acota el ancho para que un campo no mida 1600px. */
  narrow?: boolean;
  /** Aviso de lo que falta llenar en este panel, arriba de su contenido. */
  warning?: ReactNode;
  /** Marca el panel como pendiente sin texto: la seccion que aun no se empieza
      se señala con el borde, y el aviso se reserva para lo que quedo a medias. */
  pending?: boolean;
  className?: string;
  /* Sin contenido, el panel es solo su cabecera: un aviso con su accion. */
  children?: ReactNode;
}

export const Panel = ({
  id,
  title,
  description,
  icon,
  aside,
  footer,
  narrow = false,
  warning,
  pending,
  className,
  children,
}: PanelProps) => (
  <section
    id={id}
    className={`panel${narrow ? ' is-narrow' : ''}${warning || pending ? ' has-warning' : ''}${className ? ` ${className}` : ''}`}
  >
    {(title || aside) && (
      <header className={`panel-head${icon ? ' has-icon' : ''}`}>
        {icon && <span className='panel-head-icon'>{icon}</span>}
        <div>
          {title && <h2>{title}</h2>}
          {description && <p className='font-light'>{description}</p>}
        </div>
        {aside && <div className='panel-head-aside'>{aside}</div>}
      </header>
    )}

    {(warning || children) && (
      <div className='panel-body'>
        {warning && (
          <p className='panel-warning' role='status'>
            {warning}
          </p>
        )}
        {children}
      </div>
    )}

    {footer && <footer className='panel-foot'>{footer}</footer>}
  </section>
);

export default Panel;
