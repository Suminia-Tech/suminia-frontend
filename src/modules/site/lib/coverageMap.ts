import { runScene, trackProgress } from './canvasScene';
import { COLOMBIA_OUTLINE } from './colombiaOutline';
import { approach, clamp, isNarrow, lerp, smooth } from './math';

/* El mapa de Colombia en relieve de la guia de proveedores. Bajar gira la camara
   y enciende las rutas una por una.

   Las rutas son un dibujo, no la cobertura de nadie, y la pagina lo dice. */

const CITIES: Record<string, [number, number]> = {
  Medellín: [-75.57, 6.25],
  Barranquilla: [-74.8, 10.97],
  Bucaramanga: [-73.12, 7.12],
  Bogotá: [-74.08, 4.65],
  Cali: [-76.53, 3.44],
  Pasto: [-77.28, 1.21],
};
const ORIGIN = 'Medellín';
/* En el orden en que se encienden. */
const DESTINATIONS = ['Bogotá', 'Cali', 'Barranquilla', 'Bucaramanga', 'Pasto'];
const LABEL_ON_LEFT = new Set(['Cali', 'Pasto', 'Medellín']);
const TAU = Math.PI * 2;

const isInside = (lon: number, lat: number): boolean => {
  let inside = false;
  for (let i = 0, j = COLOMBIA_OUTLINE.length - 1; i < COLOMBIA_OUTLINE.length; j = i++) {
    const [x1, y1] = COLOMBIA_OUTLINE[i];
    const [x2, y2] = COLOMBIA_OUTLINE[j];
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
};

const gridDots = (): [number, number][] => {
  const dots: [number, number][] = [];
  for (let lon = -79; lon < -66.5; lon += 0.42) {
    for (let lat = -4.5; lat < 12.6; lat += 0.42) if (isInside(lon, lat)) dots.push([lon, lat]);
  }
  return dots;
};

export function createCoverageMap(
  section: HTMLElement,
  canvas: HTMLCanvasElement,
  still: boolean,
  onStage: (stage: number) => void,
): () => void {
  const dots = gridDots();
  let progress = 0;
  let camera = 0;
  let stage = -1;

  const stopTracking = trackProgress(section, (value) => {
    progress = value;
    const next = value < 0.34 ? 0 : value < 0.68 ? 1 : 2;
    if (next !== stage) {
      stage = next;
      onStage(next);
    }
  });

  const stopScene = runScene(section, canvas, ({ ctx, width, height, time, dt }) => {
    camera = still ? progress : lerp(camera, progress, approach(7, dt));
    const narrow = isNarrow();
    const scale =
      (narrow ? Math.min(width / 15.5, height / 32) : Math.min(height / 18.5, width / 27)) *
      lerp(0.96, 1.1, camera);
    const cx = narrow ? width * 0.5 : width * 0.69;
    const cy = narrow ? height * 0.375 : height * 0.54;
    const turn = lerp(0.42, -0.3, smooth(camera));
    const tilt = lerp(0.35, 0.92, smooth(camera * 1.25));
    const [cosTurn, sinTurn] = [Math.cos(turn), Math.sin(turn)];
    const [cosTilt, sinTilt] = [Math.cos(tilt), Math.sin(tilt)];

    const project = (lon: number, lat: number, z = 0): [number, number] => {
      const u = (lon + 73.3) * scale;
      const v = (lat - 4.2) * scale;
      const x = u * cosTurn - v * sinTurn;
      const y = u * sinTurn + v * cosTurn;
      const depth = 1 / (1 + (y * sinTilt) / 1500);
      return [cx + x * depth, cy - (y * cosTilt + z * sinTilt) * depth];
    };
    const outline = (z: number) => {
      ctx.beginPath();
      for (const [lon, lat] of COLOMBIA_OUTLINE) ctx.lineTo(...project(lon, lat, z));
      ctx.closePath();
    };

    /* El grosor del relieve, por capas de abajo arriba. */
    const thickness = lerp(14, 30, camera);
    ctx.fillStyle = 'rgba(2,10,22,.45)';
    outline(-thickness - 22);
    ctx.fill();
    for (let layer = 12; layer >= 1; layer--) {
      const k = 1 - layer / 12;
      outline((-thickness * layer) / 12);
      ctx.fillStyle =
        layer === 12 ? '#0a4a66' : `rgb(${lerp(9, 14, k)} ${lerp(62, 104, k)} ${lerp(92, 136, k)})`;
      ctx.fill();
    }
    outline(0);
    ctx.fillStyle = '#0f3a5c';
    ctx.fill();
    ctx.strokeStyle = '#4fd3e0';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.fillStyle = '#5d9dbd';
    for (const [lon, lat] of dots) {
      ctx.beginPath();
      ctx.arc(...project(lon, lat), narrow ? 0.9 : 1.35, 0, TAU);
      ctx.fill();
    }

    const origin = CITIES[ORIGIN];
    DESTINATIONS.forEach((name, index) => {
      const reach = smooth((camera - 0.14 - index * 0.12) / 0.16);
      if (reach <= 0) return;
      const to = CITIES[name];
      const arc = (Math.hypot(to[0] - origin[0], to[1] - origin[1]) * 0.34 + 0.6) * scale;
      const at = (u: number) =>
        project(lerp(origin[0], to[0], u), lerp(origin[1], to[1], u), 4 * u * (1 - u) * arc);
      ctx.strokeStyle = '#6fe0ea';
      ctx.lineWidth = narrow ? 2 : 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) ctx.lineTo(...at((reach * i) / 44));
      ctx.stroke();
      if (reach === 1 && !still) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(...at((time * 0.32 + index * 0.21) % 1), narrow ? 3 : 4.2, 0, TAU);
        ctx.fill();
      }
    });

    ctx.font = `500 ${narrow ? 13.5 : 16}px Rubik,sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const [name, position] of Object.entries(CITIES)) {
      const order = DESTINATIONS.indexOf(name);
      const isOrigin = order < 0;
      const lit = isOrigin ? 1 : clamp((camera - 0.26 - order * 0.12) / 0.05);
      const [x, y] = project(...position);
      ctx.fillStyle = lit > 0.5 ? '#fff' : '#7fb4cc';
      ctx.beginPath();
      ctx.arc(x, y, lit > 0.5 ? (isOrigin ? 7 : 5) : 3.5, 0, TAU);
      ctx.fill();
      if (isOrigin) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, TAU);
        ctx.stroke();
      }
      const left = LABEL_ON_LEFT.has(name);
      const labelX = x + (left ? -1 : 1) * (isOrigin ? 20 : 13);
      ctx.textAlign = left ? 'right' : 'left';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#061a33';
      ctx.globalAlpha = lerp(0.75, 1, lit);
      ctx.strokeText(name, labelX, y);
      ctx.fillStyle = '#fff';
      ctx.fillText(name, labelX, y);
      ctx.globalAlpha = 1;
    }
  });

  return () => {
    stopTracking();
    stopScene();
  };
}
