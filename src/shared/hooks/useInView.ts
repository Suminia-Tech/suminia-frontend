'use client';

import { useEffect, useState, type RefObject } from 'react';

/* Avisa, una sola vez, de que un bloque ya esta a la vista. Lo usan las
   animaciones que cuentan algo —la revision de un expediente, los pasos de una
   guia— para no gastarse antes de que alguien las mire. */
export const useInView = (ref: RefObject<Element | null>, threshold = 0.5): boolean => {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      /* Un bloque mas alto que la pantalla nunca llega a mostrarse a la mitad:
         sin el tope, en un celular la animacion no empezaria jamas. */
      { threshold: Math.min(threshold, (window.innerHeight * 0.6) / Math.max(1, element.clientHeight)) },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, seen, threshold]);

  return seen;
};
