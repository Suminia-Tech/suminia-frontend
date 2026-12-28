/* Aritmetica de las animaciones del sitio. */

export const clamp = (value: number, min = 0, max = 1): number =>
  Math.max(min, Math.min(max, value));

export const lerp = (from: number, to: number, amount: number): number =>
  from + (to - from) * amount;

/** Arranque y llegada suaves, para un avance de 0 a 1. */
export const smooth = (value: number): number => {
  const k = clamp(value);
  return k * k * (3 - 2 * k);
};

/** Cuanto acercarse al destino en este cuadro, igual a 60 que a 120 Hz. */
export const approach = (speed: number, dt: number): number => 1 - Math.exp(-dt * speed);

export const isNarrow = (): boolean => window.innerWidth < 861;
