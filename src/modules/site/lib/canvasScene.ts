import { clamp } from './math';

/* Lo comun a las escenas que se dibujan en un lienzo y avanzan con el
   desplazamiento: el mapa de Proveedores y las esferas del Ecosistema. */

export interface SceneFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Segundos desde que se cargo la pagina. */
  time: number;
  dt: number;
}

/* Dibuja solo mientras la seccion esta a la vista: fuera de ella no gasta
   bateria. Devuelve como apagarlo. */
export function runScene(
  section: HTMLElement,
  canvas: HTMLCanvasElement,
  paint: (frame: SceneFrame) => void,
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let visible = false;
  let previous = 0;
  let frame = 0;

  const measure = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const loop = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, (now - previous) / 1000 || 0.016);
    previous = now;
    ctx.clearRect(0, 0, width, height);
    if (width > 0) paint({ ctx, width, height, time: now / 1000, dt });
    if (visible) request();
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
  });
  const resize = new ResizeObserver(() => {
    measure();
    request();
  });
  intersection.observe(section);
  resize.observe(canvas);
  measure();

  return () => {
    visible = false;
    cancelAnimationFrame(frame);
    intersection.disconnect();
    resize.disconnect();
  };
}

/* El avance de 0 a 1 por un bloque alto cuyo interior se queda fijo. */
export function trackProgress(
  section: HTMLElement,
  onProgress: (progress: number) => void,
): () => void {
  let frame = 0;
  const update = () => {
    frame = 0;
    const rect = section.getBoundingClientRect();
    onProgress(clamp(-(rect.top - 72) / Math.max(1, rect.height - window.innerHeight + 72)));
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', request);
    window.removeEventListener('resize', request);
  };
}
