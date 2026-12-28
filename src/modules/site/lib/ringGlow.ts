import { clamp, isNarrow, lerp, smooth } from './math';

/* El color que se difumina detras de los anillos de la portada.

   Cuando una conexion llega a un icono, el color de ese icono sale despacio por
   todas sus aristas; cada vecino que lo recibe lo pasa a las suyas, mas tenue,
   hasta recorrer la red. Una arista se enciende una sola vez por ola.

   Va en un lienzo propio, a media resolucion y desenfocado por CSS: son manchas
   sin detalle fino, y asi cuestan una fraccion. La opacidad de ese lienzo
   (`.home-glow`) es el tope del color: donde coinciden varias olas el lienzo se
   llena, pero nunca se oscurece por encima de ese valor. */

type Point = [number, number];

export interface GlowNode {
  x: number;
  y: number;
  kind: 0 | 1 | 2;
  opacity: number;
  travelling: boolean;
}

interface RingGlowOptions {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  /** La fila de mensajes: marca donde termina el color por abajo. */
  footer: HTMLElement;
  texts: HTMLElement[];
  nodes: GlowNode[];
  links: [number, number][];
  still: boolean;
}

interface Wave {
  origin: number;
  /** Las aristas ya recorridas, compartidas por toda la ola. */
  visited: Set<number>;
  strength: number;
  exits: { link: number; to: number }[];
  age: number;
  passedOn: boolean;
}

interface Bloom {
  index: number;
  age: number;
  at: Point;
}

interface Trace {
  wave: Wave;
  points: Point[];
  color: string;
}

export interface RingGlow {
  measure: () => void;
  touch: (index: number, pointed: boolean) => void;
  step: (dt: number, linkPoint: (a: GlowNode, b: GlowNode, t: number) => Point) => void;
  drawThreads: (ctx: CanvasRenderingContext2D) => void;
  paint: () => void;
}

const EDGE_COLOR = ['64,178,226', '70,194,150', '116,146,222'] as const;
const BLOOM_COLOR = ['33,158,219', '26,184,133', '51,92,199'] as const;

const SCALE = 0.5;
const SEGMENTS = 30;
const STOPS = 14;
const TRAVEL = 2.8;
const WAVE_LIFE = 5.6;
const BLOOM_LIFE = 3.6;
const MAX_BLOOMS = 12;
/* Pausa entre olas: si cada toque soltara la suya, el fondo no descansaria. Al
   señalar un icono se atiende antes. */
const PAUSE = 4.6;
const PAUSE_POINTED = 3;

/* ----- El blanco del titular -----
   Un ovalo sin borde, con la misma curva que los anillos, y no un rectangulo por
   texto: el color y las aristas se apagan poco a poco al acercarse y no hay un
   punto donde se vea empezar el blanco. */
const VEIL_SIZE = 220;
const VEIL_EXPONENT = 2.5;
const veils = new Map<number, HTMLCanvasElement>();

const veilMask = (reach: number): HTMLCanvasElement => {
  const ready = veils.get(reach);
  if (ready) return ready;
  const mask = document.createElement('canvas');
  mask.width = mask.height = VEIL_SIZE;
  const ctx = mask.getContext('2d');
  if (ctx) {
    const image = ctx.createImageData(VEIL_SIZE, VEIL_SIZE);
    const offset = (i: number) => Math.abs(((i + 0.5) / VEIL_SIZE) * 2 - 1) * reach;
    for (let row = 0; row < VEIL_SIZE; row++) {
      for (let column = 0; column < VEIL_SIZE; column++) {
        const radius =
          (offset(column) ** VEIL_EXPONENT + offset(row) ** VEIL_EXPONENT) ** (1 / VEIL_EXPONENT);
        const k = clamp((radius - 1) / (reach - 1));
        image.data[(row * VEIL_SIZE + column) * 4 + 3] =
          255 * (1 - k * k * k * (k * (k * 6 - 15) + 10));
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  veils.set(reach, mask);
  return mask;
};

/** Borra lo dibujado detras del titular. `reach` es donde termina el desvanecido. */
export const clearBehindTitle = (
  ctx: CanvasRenderingContext2D,
  texts: HTMLElement[],
  reach: number,
): void => {
  const rects = texts.map((text) => text.getBoundingClientRect());
  const left = Math.min(...rects.map((rect) => rect.left));
  const right = Math.max(...rects.map((rect) => rect.right));
  const top = Math.min(...rects.map((rect) => rect.top));
  const bottom = Math.max(...rects.map((rect) => rect.bottom));
  const halfWidth = ((right - left) / 2) * 1.1 * reach;
  const halfHeight = ((bottom - top) / 2) * 1.2 * reach;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(
    veilMask(reach),
    (left + right) / 2 - halfWidth,
    (top + bottom) / 2 - halfHeight,
    halfWidth * 2,
    halfHeight * 2,
  );
  ctx.restore();
};

export function createRingGlow({
  canvas,
  stage,
  footer,
  texts,
  nodes,
  links,
  still,
}: RingGlowOptions): RingGlow | null {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const ctx = context;

  const waves: Wave[] = [];
  const blooms: Bloom[] = [];
  let traces: Trace[] = [];
  let sinceWave = Infinity;
  let width = 1;
  let height = 1;
  let blank = true;

  const measure = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * SCALE;
    canvas.height = height * SCALE;
  };

  const spread = (origin: number, visited: Set<number>, strength: number, age = 0) => {
    const exits: Wave['exits'] = [];
    links.forEach(([a, b], link) => {
      if ((a !== origin && b !== origin) || visited.has(link)) return;
      visited.add(link);
      exits.push({ link, to: a === origin ? b : a });
    });
    if (exits.length) waves.push({ origin, visited, strength, exits, age, passedOn: false });
  };

  const bloom = (index: number, age = 0) => {
    if (blooms.some((item) => item.index === index && item.age < 0.7)) return;
    if (blooms.length >= MAX_BLOOMS) blooms.shift();
    blooms.push({ index, age, at: [nodes[index].x, nodes[index].y] });
  };

  const touch = (index: number, pointed: boolean) => {
    bloom(index);
    if (sinceWave < (pointed ? PAUSE_POINTED : PAUSE)) return;
    sinceWave = 0;
    spread(index, new Set(), 1);
  };

  /* Con menos movimiento el color no viaja: queda una muestra fija y repartida. */
  if (still) {
    spread(5, new Set(), 1, 2.4);
    spread(10, new Set(), 1, 2.4);
    [5, 6, 2, 10, 13].forEach((index) => bloom(index, 0.9));
  }

  const step: RingGlow['step'] = (dt, linkPoint) => {
    if (!still) {
      sinceWave += dt;
      for (const wave of waves) wave.age += dt;
      for (const item of blooms) item.age += dt;
      for (let i = waves.length; i--; ) if (waves[i].age > WAVE_LIFE) waves.splice(i, 1);
      while (blooms.length && blooms[0].age > BLOOM_LIFE) blooms.shift();
    }
    for (const item of blooms) {
      const node = nodes[item.index];
      if (!node.travelling) item.at = [node.x, node.y];
    }

    traces = [];
    for (const wave of [...waves]) {
      const from = nodes[wave.origin];
      for (const exit of wave.exits) {
        const to = nodes[exit.to];
        if (from.travelling || to.travelling || from.opacity < 0.3 || to.opacity < 0.3) continue;
        const points: Point[] = [];
        for (let i = 0; i <= SEGMENTS; i++) points.push(linkPoint(from, to, i / SEGMENTS));
        traces.push({ wave, points, color: EDGE_COLOR[from.kind] });
      }
      /* El color llego a los vecinos y sigue por sus aristas. */
      if (!still && !wave.passedOn && wave.age > TRAVEL * 0.82) {
        wave.passedOn = true;
        for (const exit of wave.exits) spread(exit.to, wave.visited, wave.strength * 0.8);
      }
    }
  };

  /* Cuanto color hay en el punto `u` de la arista, segun por donde va el frente. */
  const intensity = (age: number, u: number): number => {
    const progress = age / TRAVEL;
    const behind = 1.3 * progress * (1 - 0.12 * Math.min(1, progress)) - u;
    if (behind <= 0) return 0;
    const fading = smooth((WAVE_LIFE - age) / (WAVE_LIFE * 0.62));
    return smooth(behind / 0.34) * fading * Math.exp(-Math.max(0, behind - 0.34) / 0.85);
  };

  /* Un solo trazo por arista, con degradado: por segmentos se notarian las
     uniones. `start` es la fuerza junto al icono de salida. */
  const strokeTraces = (
    target: CanvasRenderingContext2D,
    lineWidth: (age: number) => number,
    opacity: number,
    start: number,
  ) => {
    target.lineCap = 'butt';
    for (const { wave, points, color } of traces) {
      const gradient = target.createLinearGradient(...points[0], ...points[SEGMENTS]);
      const level = (wave.strength * opacity) / Math.sqrt(Math.max(1, wave.exits.length * 0.55));
      let peak = 0;
      for (let i = 0; i <= STOPS; i++) {
        const u = i / STOPS;
        const alpha = Math.min(1, intensity(wave.age, u) * level * lerp(start, 1, smooth(u / 0.3)));
        peak = Math.max(peak, alpha);
        gradient.addColorStop(u, `rgba(${color},${alpha.toFixed(3)})`);
      }
      if (peak < 0.01) continue;
      target.strokeStyle = gradient;
      target.lineWidth = lineWidth(wave.age);
      target.beginPath();
      points.forEach((point) => target.lineTo(...point));
      target.stroke();
    }
  };

  /* La arista encendida, nitida, en el lienzo de los anillos. */
  const drawThreads = (target: CanvasRenderingContext2D) => {
    target.save();
    target.globalAlpha = 1;
    strokeTraces(target, () => 1.8, 0.5, 1);
    target.restore();
  };

  /* El color que se abre alrededor del icono tocado. Son tres manchas que se
     separan al crecer, para que no se lea un circulo. */
  const drawBlooms = (narrow: boolean) => {
    for (const { index, age, at } of blooms) {
      const open = 1 - Math.exp(-age * 1.15);
      const radius = (26 + 46 * open) * (narrow ? 0.62 : 1) * 1.9;
      const level =
        smooth(age / 0.7) * Math.max(0, 1 - age / BLOOM_LIFE) ** 1.5 * lerp(1.25, 0.95, open);
      const alpha = 0.2 * level;
      if (alpha < 0.004) continue;
      const color = BLOOM_COLOR[nodes[index].kind];
      for (let i = 0; i < 3; i++) {
        const angle = index * 1.7 + i * 2.1 + age * 0.12;
        const x = at[0] + Math.cos(angle) * radius * 0.2 * open;
        const y = at[1] + Math.sin(angle) * radius * 0.2 * open;
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        for (let stop = 0; stop <= 8; stop++) {
          const u = stop / 8;
          const falloff = Math.exp(-4.1 * u * u) * (1 - u * u);
          gradient.addColorStop(u, `rgba(${color},${(alpha * falloff).toFixed(3)})`);
        }
        ctx.fillStyle = gradient;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
  };

  /* Bajo la cabecera y sobre la fila de mensajes el color tambien se apaga en
     rampa: las dos quedan sobre blanco. */
  const fadeEdge = (solid: number, clear: number) => {
    const gradient = ctx.createLinearGradient(0, solid, 0, clear);
    gradient.addColorStop(0, '#000');
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    if (solid < clear) ctx.fillRect(0, 0, width, clear);
    else ctx.fillRect(0, clear, width, height - clear);
  };

  const paint = () => {
    const bottom = footer.getBoundingClientRect().top;
    const empty = bottom < 0 || (!traces.length && !blooms.length);
    if (empty && blank) return;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, width, height);
    blank = empty;
    if (empty) return;

    const narrow = isNarrow();
    const top = stage.getBoundingClientRect().top;
    const spreadWidth = (age: number) =>
      lerp(40, 70, smooth((age / WAVE_LIFE) * 1.2)) * (narrow ? 0.62 : 1);
    drawBlooms(narrow);
    strokeTraces(ctx, spreadWidth, narrow ? 0.675 : 0.9, 0.65);
    clearBehindTitle(ctx, texts, narrow ? 1.35 : 2.1);
    ctx.globalCompositeOperation = 'destination-out';
    fadeEdge(top - 6, top + 50);
    fadeEdge(bottom - 14, bottom - 64);
    ctx.globalCompositeOperation = 'source-over';
  };

  return { measure, touch, step, drawThreads, paint };
}
