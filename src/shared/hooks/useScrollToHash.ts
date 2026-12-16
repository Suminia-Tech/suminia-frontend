'use client';

import { useEffect } from 'react';

/* Lleva al elemento del `#ancla` de la URL cuando la pantalla ya lo pinto, y
   lo resalta un momento para que se vea a donde se llego.

   Next intenta desplazarse al ancla al navegar, pero en una pantalla que carga
   sus datos el elemento todavia no existe en ese instante: se queda arriba de
   la pagina. Por eso espera a `ready`. Escucha tambien `hashchange`, para los
   enlaces a otro panel de la misma pagina. */
/* Baja hasta el elemento y lo resalta con `is-targeted`; el aspecto y la
   duracion del resalte los decide el CSS de cada elemento. Se quita y se
   vuelve a poner para que la animacion arranque de nuevo en cada clic. */
let quitarResalteActual: number | undefined;
export const scrollToAndHighlight = (destino: HTMLElement | null) => {
  if (!destino) return;
  destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
  destino.classList.remove('is-targeted');
  void destino.offsetWidth;
  destino.classList.add('is-targeted');
  window.clearTimeout(quitarResalteActual);
  quitarResalteActual = window.setTimeout(() => destino.classList.remove('is-targeted'), 4500);
};

export const useScrollToHash = (ready: boolean) => {
  useEffect(() => {
    if (!ready) return;

    const irAlAncla = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      scrollToAndHighlight(document.getElementById(id));
    };

    /* Un cuadro despues de que React pinte, para que el panel ya mida lo que
       mide y el desplazamiento caiga donde es. */
    const cuadro = window.requestAnimationFrame(irAlAncla);
    /* Tambien un cuadro despues en `hashchange`: el ancla puede abrir otra
       pestaña, y su panel no existe hasta que React la pinta. */
    let cuadroAncla: number | undefined;
    const alCambiar = () => {
      window.cancelAnimationFrame(cuadroAncla ?? 0);
      cuadroAncla = window.requestAnimationFrame(irAlAncla);
    };
    window.addEventListener('hashchange', alCambiar);

    return () => {
      window.cancelAnimationFrame(cuadro);
      window.cancelAnimationFrame(cuadroAncla ?? 0);
      window.removeEventListener('hashchange', alCambiar);
    };
  }, [ready]);
};
