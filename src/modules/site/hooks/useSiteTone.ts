'use client';

import { useEffect, type RefObject } from 'react';

const BODY_CLASS = 'has-site-tone';
const DARK_CLASS = 'site-dark';

/* La pagina pasa de blanco a azul oscuro y vuelve segun la seccion que se esta
   leyendo: manda la ultima `[data-tone]` que ya cruzo la mitad de la pantalla.

   El tono va en el body porque tambien lo siguen la cabecera y el fondo, que
   estan fuera de la pagina. Se retira al salir: el catalogo no puede heredarlo. */
export const useSiteTone = (root: RefObject<HTMLElement | null>): void => {
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const { classList } = document.body;
    let frame = 0;

    const update = () => {
      frame = 0;
      const sections = [...element.querySelectorAll<HTMLElement>('[data-tone]')];
      const line = window.innerHeight * 0.52;
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top < line) current = section;
      }
      classList.toggle(DARK_CLASS, current?.dataset.tone === 'dark');
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    classList.add(BODY_CLASS);
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      classList.remove(BODY_CLASS, DARK_CLASS);
    };
  }, [root]);
};
