import { SITE_ICONS } from '@/shared/lib/siteIcons';

import { runScene, trackProgress } from './canvasScene';
import { ECOSYSTEM } from './content';
import { approach, isNarrow, lerp } from './math';

/* Suminia en el centro y las cuatro iniciativas girando a su alrededor. Bajar
   trae cada una al frente; tambien se elige con los botones o pulsandola. */

const COUNT = ECOSYSTEM.length;
const TAU = Math.PI * 2;
type Rgb = [number, number, number];
const NIGHT: Rgb = [6, 26, 51];
const WHITE: Rgb = [255, 255, 255];

const toRgb = (hex: string): Rgb =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, amount: number): string =>
  `rgb(${a.map((value, i) => Math.round(lerp(value, b[i], amount))).join(' ')})`;

export interface EcosystemSpheres {
  /** Lleva la pagina hasta la iniciativa elegida. */
  goTo: (index: number) => void;
  destroy: () => void;
}

export function createEcosystemSpheres(
  section: HTMLElement,
  canvas: HTMLCanvasElement,
  still: boolean,
  onActive: (index: number) => void,
): EcosystemSpheres {
  const mark = new Image();
  mark.src = '/assets/images/site/mark.webp';
  const icons = ECOSYSTEM.map((item) => new Path2D(SITE_ICONS[item.icon]));
  const colors = ECOSYSTEM.map((item) => toRgb(item.color));

  /* -1 es la presentacion, antes de la primera iniciativa. */
  let active = -1;
  let spin = 0;
  let zoom = ECOSYSTEM.map(() => 0);
  let hits: { index: number; x: number; y: number; radius: number }[] = [];

  const stopTracking = trackProgress(section, (progress) => {
    const next = Math.min(COUNT, Math.floor(progress * (COUNT + 1))) - 1;
    if (next === active) return;
    active = next;
    onActive(next);
  });

  const goTo = (index: number) => {
    const travel = section.offsetHeight - window.innerHeight + 72;
    const top = section.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({
      top: top + (travel * (index + 1.5)) / (COUNT + 1),
      behavior: still ? 'auto' : 'smooth',
    });
  };

  const stopScene = runScene(section, canvas, ({ ctx, width, height, dt }) => {
    const narrow = isNarrow();
    const cx = narrow ? width * 0.5 : width * 0.7;
    const cy = narrow ? height * 0.265 : height * 0.42;
    const orbitX = narrow ? width * 0.37 : Math.min(width * 0.22, height * 0.42);
    const orbitY = orbitX * (narrow ? 0.8 : 0.62);
    const radius = narrow ? width * 0.115 : Math.min(width * 0.056, height * 0.108);
    const ease = still ? 1 : approach(4.5, dt);

    if (active < 0) spin += still ? 0 : dt * 0.22;
    else {
      const turn = Math.PI / 2 - (active * TAU) / COUNT - spin;
      spin += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease;
    }
    zoom = zoom.map((value, i) => lerp(value, i === active ? 1 : 0, ease));

    const ball = (x: number, y: number, r: number, color: Rgb) => {
      const shade = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x - r * 0.1, y - r * 0.1, r * 1.12);
      shade.addColorStop(0, mix(color, WHITE, 0.72));
      shade.addColorStop(0.28, mix(color, WHITE, 0.18));
      shade.addColorStop(0.68, mix(color, NIGHT, 0.12));
      shade.addColorStop(1, mix(color, NIGHT, 0.62));
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    };
    const orbit = (scale: number, from: number, to: number) => {
      ctx.strokeStyle = '#2f6286';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, orbitX * scale, orbitY * scale, 0, from, to);
      ctx.stroke();
    };

    const spheres = ECOSYSTEM.map((item, index) => {
      const angle = spin + (index * TAU) / COUNT;
      const depth = Math.sin(angle);
      return {
        item,
        index,
        depth,
        x: cx + Math.cos(angle) * orbitX,
        y: cy + depth * orbitY,
        radius: radius * (1 + depth * 0.26 + zoom[index] * 0.26),
      };
    }).sort((a, b) => a.depth - b.depth);

    const drawSphere = ({ item, index, x, y, radius: r }: (typeof spheres)[number]) => {
      ctx.globalAlpha = active < 0 || index === active ? 1 : 0.62;
      ball(x, y, r, colors[index]);
      const scale = (r * 0.88) / 24;
      ctx.save();
      ctx.translate(x - 12 * scale, y - 12 * scale);
      ctx.scale(scale, scale);
      ctx.strokeStyle = '#0b2342';
      ctx.lineWidth = 1.7;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.stroke(icons[index]);
      ctx.restore();
      if (!narrow || active < 0 || index === active) {
        ctx.font = `500 ${narrow ? 14 : 17}px Rubik,sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.fillText(item.shortName, x, y + r + (narrow ? 20 : 26));
      }
      ctx.globalAlpha = 1;
    };

    /* Primero la mitad de atras de las orbitas, luego el centro y encima lo que
       pasa por delante. */
    orbit(1, Math.PI, TAU);
    orbit(0.62, Math.PI, TAU);
    spheres.filter((sphere) => sphere.depth < 0).forEach(drawSphere);
    const core = narrow ? width * 0.125 : Math.min(width * 0.064, height * 0.122);
    ball(cx, cy, core, [226, 240, 247]);
    if (mark.complete && mark.naturalWidth) {
      ctx.drawImage(mark, cx - core * 0.58, cy - core * 0.57, core * 1.16, core * 1.14);
    }
    orbit(0.62, 0, Math.PI);
    orbit(1, 0, Math.PI);
    spheres.filter((sphere) => sphere.depth >= 0).forEach(drawSphere);
    hits = spheres;
  });

  const pick = (event: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = [...hits]
      .reverse()
      .find((sphere) => Math.hypot(sphere.x - x, sphere.y - y) < sphere.radius);
    if (hit) goTo(hit.index);
  };
  canvas.addEventListener('click', pick);

  return {
    goTo,
    destroy: () => {
      stopTracking();
      stopScene();
      canvas.removeEventListener('click', pick);
    },
  };
}
