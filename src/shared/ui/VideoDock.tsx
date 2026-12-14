'use client';

import { useEffect, useState } from 'react';
import { Maximize2, Minimize2, PlayCircle, X } from 'react-feather';

/* Un video que se ve sin salir de la pantalla: una ventana pequeña abajo a la
   izquierda, que se puede ampliar al centro y cerrar. Se queda abierta
   mientras se trabaja, de modo que el recorrido se sigue paso a paso sobre la
   misma pantalla que explica.

   Sin `src` muestra el hueco del video con un aviso: los recorridos se
   graban al final, y la ventana ya queda lista para recibirlos. */
interface VideoDockProps {
  title: string;
  src?: string;
  onClose: () => void;
}

export const VideoDock = ({ title, src, onClose }: VideoDockProps) => {
  const [ampliado, setAmpliado] = useState(false);

  /* Escape primero reduce y despues cierra, como cualquier visor. */
  useEffect(() => {
    const alPulsar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (ampliado) setAmpliado(false);
      else onClose();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [ampliado, onClose]);

  return (
    <>
      {ampliado && <div className='video-dock-backdrop' onClick={() => setAmpliado(false)} />}
      <section
        className={`video-dock${ampliado ? ' is-expanded' : ''}`}
        role='dialog'
        aria-label={title}
      >
        <header className='video-dock-head'>
          <strong>{title}</strong>
          <div className='video-dock-actions'>
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm'
              aria-label={ampliado ? 'Reducir video' : 'Ampliar video'}
              title={ampliado ? 'Reducir' : 'Ampliar'}
              onClick={() => setAmpliado((actual) => !actual)}
            >
              {ampliado ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm'
              aria-label='Cerrar video'
              title='Cerrar'
              onClick={onClose}
            >
              <X size={14} />
            </button>
          </div>
        </header>
        <div className='video-dock-screen'>
          {src ? (
            <video src={src} controls autoPlay />
          ) : (
            <div className='video-dock-empty'>
              <PlayCircle size={40} strokeWidth={1.4} />
              <span>El video del recorrido estará disponible próximamente.</span>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default VideoDock;
