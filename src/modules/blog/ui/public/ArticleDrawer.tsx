'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ExternalLink, X } from 'react-feather';

/* El panel que se desliza desde la derecha con un articulo, sobre la lista
   del blog.

   Es una ruta interceptada: al abrirlo la URL pasa a ser la del articulo, de
   modo que se puede copiar y compartir, y quien la abre directamente —o
   recarga— recibe la pagina completa. Cerrar es volver atras en el
   historial: la lista sigue donde estaba, con su scroll.

   La salida se anima antes de navegar: si se volviera atras de inmediato,
   el panel desapareceria de golpe. */

const EXIT_MS = 260;

interface ArticleDrawerProps {
  title: string;
  /** Para "Abrir en página completa". */
  href: string;
  children: ReactNode;
}

export const ArticleDrawer = ({ title, href, children }: ArticleDrawerProps) => {
  const router = useRouter();
  const [closing, setClosing] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => router.back(), EXIT_MS);
  };

  /* Escape cierra; la pagina de atras no se desplaza mientras el panel esta
     abierto, o la rueda del raton moveria la lista y no el articulo. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
    // close cambia en cada render; el efecto solo debe montarse una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Al pasar a otro articulo desde los relacionados, el panel se reutiliza:
     se vuelve arriba para empezar a leer por el titulo. */
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [href]);

  return (
    <div className={`blog-drawer${closing ? ' is-closing' : ''}`}>
      <div className='blog-drawer-veil' onClick={close} role='presentation' />
      <div
        className='blog-drawer-panel'
        role='dialog'
        aria-modal='true'
        aria-label={title}
        ref={panel}
      >
        <div className='blog-drawer-bar'>
          <a href={href} className='btn btn-outline-secondary btn-sm btn-with-icon'>
            <ExternalLink size={14} />
            Abrir en página completa
          </a>
          <button
            type='button'
            className='blog-drawer-close'
            onClick={close}
            ref={closeButton}
            aria-label='Cerrar artículo'
            title='Cerrar'
          >
            <X size={20} />
          </button>
        </div>
        <div className='blog-drawer-body'>{children}</div>
      </div>
    </div>
  );
};

export default ArticleDrawer;
