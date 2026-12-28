import { CATEGORY_THEMES, type CategoryKey } from '@/shared/config/categoryTheme';
import { SITE_ICONS, type SiteIconName } from '@/shared/lib/siteIcons';

import { approach, clamp, isNarrow, lerp, smooth } from './math';
import { clearBehindTitle, createRingGlow } from './ringGlow';
import { createRingSilk } from './ringSilk';

/* El movimiento de la portada: los anillos que rodean el titular y el recorrido
   de sus iconos por el resto de la pagina.

   - Arriba, dos anillos giran en sentidos contrarios. Dentro van las seis lineas
     del catalogo; fuera, quienes compran y quienes venden. Las curvas unen a los
     que se relacionan.
   - Al bajar, las seis lineas salen del anillo y aterrizan cada una en su panel
     de "Explora por categoría"; despues bajan a los filtros de productos. Los
     pasos de la guia bajan a los paneles del Ecosistema.
   - Todo depende de la posicion de la pagina y no del tiempo: al subir, los
     iconos vuelven por donde vinieron.

   Vive fuera de React porque se dibuja en cada cuadro. El trato con los
   componentes es corto: el motor encuentra las piezas por atributos `data-*`,
   escribe el estado en `data-landed` —nunca en `className`, que React pisaria al
   volver a pintar— y avisa por funciones de cuando abrir un grupo de paneles.

   `still` es la version de quien pidio menos movimiento: anillos quietos, sin
   recorrido, y todo lo demas a la vista desde el principio. */

export interface HomeJourneyOptions {
  root: HTMLElement;
  still: boolean;
  /** Las seis categorias ya aterrizaron (true) o volvieron a salir (false). */
  onCategoriesLanded: (landed: boolean) => void;
  onEcosystemLanded: (landed: boolean) => void;
  onCategoryPick: (key: CategoryKey) => void;
}

type Point = [number, number];
type Curve = [number, number, number, number];
type Box = [number, number, number, number];
type Side = 'below' | 'above' | 'left' | 'right';

/* 0 linea del catalogo, 1 quien compra, 2 quien vende. */
type Kind = 0 | 1 | 2;

interface RingNode {
  index: number;
  icon: SiteIconName;
  label: string;
  kind: Kind;
  x: number;
  y: number;
  size: number;
  opacity: number;
  fill: number;
  labelOpacity: number;
  vx: number;
  vy: number;
  stiffness: number;
  labelFade: number;
  labelWidth: number;
  side: Side;
  /** La posicion en el anillo, mientras el icono viaja a su panel. */
  home: Point | null;
  travelling: boolean;
  linkFade: number;
  route: { from: Point; via: Point; to: Point; eased: number; raw: number } | null;
}

const TAU = Math.PI * 2;
const CATEGORY_COUNT = CATEGORY_THEMES.length;

const NODES: [SiteIconName, string, Kind][] = [
  ...CATEGORY_THEMES.map((theme): [SiteIconName, string, Kind] => [theme.icon, theme.ringLabel, 0]),
  ['hospital', 'Clínicas y hospitales', 1],
  ['pharmacy', 'Farmacias', 1],
  ['laboratory', 'Laboratorios', 1],
  ['office', 'Consultorios', 1],
  ['professional', 'Profesionales', 1],
  ['manufacturer', 'Fabricantes', 2],
  ['distributor', 'Distribuidores', 2],
  ['importer', 'Importadores', 2],
];

/* Quien se relaciona con quien, por posicion en NODES. */
const LINKS: [number, number][] = [
  [0, 6], [0, 9], [0, 10], [1, 6], [1, 8], [2, 6], [2, 9], [2, 10], [3, 6], [3, 8], [3, 9], [4, 6],
  [4, 9], [5, 6], [5, 7], [11, 0], [11, 3], [11, 4], [12, 0], [12, 5], [12, 1], [13, 2], [13, 1], [13, 5],
];

const INK = ['#077fad', '#0a7358', '#0d2e5c'] as const;
/* El tono tranquilo de los anillos: el titular manda, y solo el icono señalado
   toma el color pleno. */
const VEIL = ['#d6ecf6', '#d6ece3', '#dbe4ef'] as const;
const EDGE = ['#94c6db', '#98cab9', '#a3b4cb'] as const;
const LINK_COLOR = '#6fa9c4';
const RING_COLOR = '#7db3cc';

/* Los anillos no son elipses exactas: con hombros mas llenos rodean el texto sin
   alejarse de el mas de la cuenta. */
const RING_EXPONENT = 2.5;
const ringRadius = (angle: number): number =>
  1 /
  (Math.abs(Math.cos(angle)) ** RING_EXPONENT + Math.abs(Math.sin(angle)) ** RING_EXPONENT) **
    (1 / RING_EXPONENT);

const linkedTo = (index: number): number[] =>
  LINKS.filter((link) => link.includes(index)).map(([a, b]) => (a === index ? b : a));

const overlaps = (a: Box, b: Box, margin: number): boolean =>
  a[0] < b[2] + margin && a[2] > b[0] - margin && a[1] < b[3] + margin && a[3] > b[1] - margin;

const boxOf = (element: Element): Box => {
  const rect = element.getBoundingClientRect();
  return [rect.left, rect.top, rect.right, rect.bottom];
};

const pageTop = (element: Element): number =>
  element.getBoundingClientRect().top + window.scrollY;

const bezierPoint = (a: Point, c: Curve, b: Point, t: number): Point => {
  const v = 1 - t;
  return [0, 1].map(
    (axis) =>
      v * v * v * a[axis] +
      3 * v * v * t * c[axis] +
      3 * v * t * t * c[axis + 2] +
      t * t * t * b[axis],
  ) as Point;
};

/* El segundo tramo: baja recto, cruza y vuelve a bajar. */
const dropPoint = (from: Point, to: Point, t: number): Point => {
  const middle = (from[1] + to[1]) / 2;
  return bezierPoint(from, [from[0], middle, to[0], middle], to, t);
};

const percent = (value: number): string => `${(value * 100).toFixed(1)}%`;

export function createHomeJourney({
  root,
  still,
  onCategoriesLanded,
  onEcosystemLanded,
  onCategoryPick,
}: HomeJourneyOptions): () => void {
  const one = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector);
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];

  const canvas = one<HTMLCanvasElement>('[data-rings-canvas]');
  const stage = one('[data-rings-stage]');
  const context = canvas?.getContext('2d');
  const texts = all('[data-rings-text]');
  const categoriesSection = one('[data-journey="categories"]');
  const categoryPanels = all('[data-category-panel]');
  if (!canvas || !stage || !context || texts.length < 3 || !categoriesSection) return () => {};
  const ctx = context;

  const cleanups: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(
    type: K,
    handler: (event: WindowEventMap[K]) => void,
  ) => {
    window.addEventListener(type, handler, { passive: true });
    cleanups.push(() => window.removeEventListener(type, handler));
  };

  const paths = Object.fromEntries(
    NODES.map(([icon]) => [icon, new Path2D(SITE_ICONS[icon])]),
  ) as Partial<Record<SiteIconName, Path2D>>;
  const mark = new Image();
  mark.src = '/assets/images/site/mark.webp';

  const nodes: RingNode[] = NODES.map(([icon, label, kind], index) => ({
    index,
    icon,
    label,
    kind,
    x: 0,
    y: 0,
    size: 0,
    opacity: 0,
    fill: 0,
    labelOpacity: 0,
    vx: 0,
    vy: 0,
    stiffness: 60 + ((index * 31) % 40),
    labelFade: 0,
    labelWidth: 0,
    side: 'below',
    home: null,
    travelling: false,
    linkFade: 1,
    route: null,
  }));

  const glowCanvas = one<HTMLCanvasElement>('[data-rings-glow]');
  const promises = one('[data-rings-promises]');
  const glow =
    glowCanvas && promises
      ? createRingGlow({ canvas: glowCanvas, stage, footer: promises, texts, nodes, links: LINKS, still })
      : null;

  const silkCanvas = one<HTMLCanvasElement>('[data-rings-silk]');
  const silk = silkCanvas && promises ? createRingSilk(silkCanvas, nodes.length, still) : null;
  if (silk) cleanups.push(silk.destroy);

  /* ----- Medidas ----- */
  let width = 1;
  let height = 1;
  let dpr = 1;
  let narrow = false;
  const measure = () => {
    nodes.forEach((node) => {
      node.labelWidth = 0;
    });
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    narrow = isNarrow();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    glow?.measure();
    silk?.measure();
  };

  /* ----- Estado de los anillos ----- */
  let onRings = true;
  let sceneTime = 0;
  let clock = 0;
  let spin = 0;
  let scrollSpeed = 0;
  let lastScroll = window.scrollY;
  let focused = -1;
  let highlighted = 0;
  let sinceHighlight = 0;
  let first = true;
  let nodeRadius = 21;
  let ringMargin = 36;
  const pointer: Point = [-999, -999];
  const linkState = LINKS.map(() => ({ progress: 0, opacity: 0, owner: -1, color: '', pulse: 0 }));

  const ringRadii = (box: DOMRect): [Point, Point] => {
    if (narrow) {
      return [
        [box.width * 0.25, box.height * 0.25],
        [box.width * 0.42, box.height * 0.41],
      ];
    }
    nodeRadius = clamp(box.height / 31, 15.5, 21);
    ringMargin = clamp(box.height * 0.056, 20, 38);
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const outer: Point = [
      Math.min(width * 0.396, width / 2 - 110, 660),
      box.height / 2 - nodeRadius - 22 - ringMargin,
    ];
    const rects = texts.map((text) => text.getBoundingClientRect());
    const textReach = Math.max(cy - rects[0].top, rects[2].bottom - cy);
    const innerY =
      outer[1] - clamp(outer[1] - textReach - nodeRadius - 30, nodeRadius * 2 + 3, 72);
    /* El anillo de dentro se abre lo justo para librar cada linea de texto. */
    const margin = (nodeRadius + 26) * 0.8;
    let innerX = 0;
    for (const rect of rects) {
      const reachX = Math.max(cx - rect.left, rect.right - cx) + margin;
      const reachY = Math.max(cy - rect.top, rect.bottom - cy) + margin;
      const room = Math.max(0.12, 1 - Math.min(1, reachY / innerY) ** RING_EXPONENT);
      innerX = Math.max(innerX, reachX / room ** (1 / RING_EXPONENT));
    }
    return [
      [Math.max(outer[0] * 0.7, Math.min(innerX, outer[0] - nodeRadius * 2 - 22)), innerY],
      outer,
    ];
  };

  const target = (node: RingNode, box: DOMRect, radii: [Point, Point]) => {
    const { index } = node;
    if (!onRings) {
      return {
        x: lerp(node.x, width * (index % 2 ? 1.08 : -0.08), 0.5),
        y: node.y,
        size: 0.2,
        opacity: 0,
        fill: 0,
        labelOpacity: 0,
      };
    }
    const active = focused >= 0 ? focused : highlighted;
    const related = index === active || linkedTo(active).includes(index);
    const isCategory = index < CATEGORY_COUNT;
    const count = isCategory ? CATEGORY_COUNT : nodes.length - CATEGORY_COUNT;
    const angle =
      ((isCategory ? index : index - CATEGORY_COUNT) / count) * TAU +
      (isCategory ? spin + (still ? 0.5236 : 0.3) : -spin * 0.62);
    const [rx, ry] = radii[isCategory ? 0 : 1];
    const reach = narrow ? 1 : ringRadius(angle);
    return {
      x: box.left + box.width / 2 + Math.cos(angle) * rx * reach,
      y: box.top + box.height / 2 + Math.sin(angle) * ry * reach,
      size: narrow ? 19 : nodeRadius,
      opacity: 1,
      fill: related ? 1 : 0,
      labelOpacity: narrow && !related ? 0 : 1,
    };
  };

  const moveNodes = (box: DOMRect, dt: number) => {
    const radii = ringRadii(box);
    for (const node of nodes) {
      if (node.home) [node.x, node.y] = node.home;
      const goal = target(node, box, radii);
      const size = goal.size * (focused === node.index ? 1.18 : 1);
      if (still) {
        Object.assign(node, goal, { size });
        continue;
      }
      if (first) {
        Object.assign(node, { x: width / 2, y: box.top + box.height / 2, size: 4, opacity: 0 });
        node.fill = goal.fill;
        node.labelOpacity = goal.labelOpacity;
        continue;
      }
      const damping = 1.8 * Math.sqrt(node.stiffness);
      node.vx += ((goal.x - node.x) * node.stiffness - node.vx * damping) * dt;
      node.vy += ((goal.y - node.y) * node.stiffness - node.vy * damping) * dt;
      node.x += node.vx * dt;
      node.y += node.vy * dt;
      const ease = Math.min(1, dt * 9);
      node.size += (size - node.size) * ease;
      node.opacity += (goal.opacity - node.opacity) * ease;
      node.fill += (goal.fill - node.fill) * ease;
      node.labelOpacity += (goal.labelOpacity - node.labelOpacity) * ease;
    }
  };

  /* ----- Primer tramo: del anillo a los paneles ----- */
  const flyingChips = all('[data-journey-chip]');
  const landing = categoryPanels.map(() => 0);
  let descent = -1;
  let categoriesOpen = false;
  let steppedThisFrame = false;

  const land = (panel: HTMLElement, landed: boolean) => {
    const value = landed ? 'true' : 'false';
    if (panel.dataset.landed !== value) panel.dataset.landed = value;
  };

  const descentProgress = (): number => {
    const viewport = window.innerHeight;
    const start = Math.max(40, pageTop(stage) + stage.offsetHeight - viewport * 0.97);
    const end = pageTop(categoriesSection) - viewport * (narrow ? 0.36 : 0.52);
    return clamp((window.scrollY - start) / Math.max(200, end - start));
  };

  const stepDescent = (dt: number) => {
    steppedThisFrame = true;
    const progress = descentProgress();
    const jump = descent < 0;
    const ease = jump ? 1 : approach(12, dt);
    descent = lerp(Math.max(0, descent), progress, ease);
    let allLanded = true;

    categoryPanels.forEach((panel, index) => {
      const node = nodes[index];
      const chip = flyingChips[index];
      const dock = panel.querySelector('[data-chip]');
      if (!chip || !dock) return;
      node.home = [node.x, node.y];

      let value = lerp(landing[index], progress, ease);
      if (value > 0.997) value = 1;
      if (value < 0.003) value = 0;
      landing[index] = value;

      /* En celular llegan primero los de abajo, para no pasar por encima de
         paneles ya ocupados. */
      const step = narrow ? 0.08 : 0.055;
      const order = (narrow ? CATEGORY_COUNT - 1 - index : index) * step;
      const raw = clamp((value - order) / (1 - (CATEGORY_COUNT - 1) * step));
      const eased = smooth(raw);
      const landed = raw >= 1;
      const flying = raw > 0;
      const rect = dock.getBoundingClientRect();
      const to: Point = [rect.left + rect.width / 2, rect.top + rect.height / 2];

      land(panel, landed);
      if (!landed) allLanded = false;
      node.travelling = flying;
      node.linkFade = 1 - clamp((eased - 0.25) / 0.7);
      chip.style.visibility = flying && !landed ? 'visible' : 'hidden';
      if (!flying) {
        node.route = null;
        return;
      }

      const from = node.home;
      const outward = from[0] < width / 2 ? -1 : 1;
      const via: Point = [
        clamp(from[0] + outward * Math.min(190, width * 0.13), 30, width - 30),
        lerp(from[1], to[1], 0.5),
      ];
      node.route = { from, via, to, eased, raw };
      const v = 1 - eased;
      node.x = v * v * from[0] + 2 * v * eased * via[0] + eased * eased * to[0];
      node.y = v * v * from[1] + 2 * v * eased * via[1] + eased * eased * to[1];
      if (landed) return;
      const scale = lerp(node.size, rect.width / 2, eased) / 26;
      chip.style.transform = `translate(${node.x - 26}px,${node.y - 26}px) scale(${scale})`;
      chip.style.setProperty('--k', percent(eased));
      chip.style.setProperty('--a', percent(node.fill * (1 - eased)));
    });

    if (allLanded && !categoriesOpen) {
      categoriesOpen = true;
      onCategoriesLanded(true);
    } else if (!allLanded && categoriesOpen && descent < 0.9) {
      categoriesOpen = false;
      onCategoriesLanded(false);
    }
  };

  /* Si se baja de golpe —la tecla Fin, un enlace— el primer viaje se da por
     terminado, sin iconos sueltos por la pagina. */
  const finishDescent = () => {
    descent = 1;
    categoryPanels.forEach((panel, index) => {
      landing[index] = 1;
      if (flyingChips[index]) flyingChips[index].style.visibility = 'hidden';
      land(panel, true);
    });
    if (!categoriesOpen) {
      categoriesOpen = true;
      onCategoriesLanded(true);
    }
  };

  const strokeTrail = (color: string, raw: number, point: (t: number) => Point, from: number, to: number) => {
    if (to - from < 0.01) return;
    ctx.globalAlpha = (narrow ? 0.4 : 0.75) * clamp(raw * 5);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) ctx.lineTo(...point(lerp(from, to, i / 30)));
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  /* La estela de cada icono, que se recoge al llegar. */
  const drawDescentTrails = () => {
    nodes.slice(0, CATEGORY_COUNT).forEach((node, index) => {
      if (!node.route || landing[index] >= 1) return;
      const { from, via, to, eased, raw } = node.route;
      const tail = smooth((raw - 0.45) / 0.55) * eased;
      strokeTrail(
        CATEGORY_THEMES[index].color,
        raw,
        (t) => {
          const v = 1 - t;
          return [
            v * v * from[0] + 2 * v * t * via[0] + t * t * to[0],
            v * v * from[1] + 2 * v * t * via[1] + t * t * to[1],
          ];
        },
        tail,
        eased,
      );
    });
  };

  /* ----- Segundo tramo: de un bloque al siguiente ----- */
  interface Hop {
    box: string;
    source: string;
    panels: string;
    dock: string;
    chips: HTMLElement[];
    /** El ancho del destino que corresponde al icono a tamaño natural. */
    dockSize: number;
    settle: () => number;
    fades: boolean;
    reversed: boolean;
    progress: (number | undefined)[];
    open: boolean;
    onLanded?: (landed: boolean) => void;
  }

  const hops: Hop[] = [
    {
      box: '[data-journey="categories"]',
      source: '[data-category-panel] [data-chip]',
      panels: '[data-category-filter]',
      dock: '.site-icon',
      chips: all('[data-hop-chip="filters"]'),
      dockSize: 26,
      settle: () => 0.6,
      fades: true,
      reversed: false,
      progress: [],
      open: false,
    },
    {
      box: '[data-journey="guide"]',
      source: '[data-guide-step] [data-chip]',
      panels: '[data-ecosystem-panel]',
      dock: '[data-chip]',
      chips: all('[data-hop-chip="ecosystem"]'),
      dockSize: 52,
      settle: () => (narrow ? 0.45 : 0.6),
      fades: false,
      reversed: true,
      progress: [],
      open: false,
      onLanded: onEcosystemLanded,
    },
  ];

  const stepHops = (dt: number) => {
    if (!steppedThisFrame && categoriesSection.getBoundingClientRect().bottom <= 0 && descent < 1) {
      finishDescent();
    }
    steppedThisFrame = false;

    const viewport = window.innerHeight;
    const ease = approach(12, dt);
    for (const hop of hops) {
      const box = one(hop.box);
      const sources = all(hop.source);
      const panels = all(hop.panels);
      if (!box || sources.length === 0 || panels.length === 0) continue;

      const start = pageTop(box) + box.offsetHeight - viewport * (narrow ? 0.72 : 0.82);
      const end = Math.max(start + viewport * 0.3, pageTop(panels[0]) - viewport * hop.settle());
      const goal = clamp((window.scrollY - start) / (end - start));
      const exit = box.getBoundingClientRect().bottom;
      const count = hop.chips.length;
      let allLanded = true;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, exit, width, viewport * 3);
      ctx.clip();
      hop.chips.forEach((chip, index) => {
        const panel = panels[index];
        const source = sources[index];
        const dock = panel?.querySelector(hop.dock);
        if (!panel || !source || !dock) return;

        const previous = hop.progress[index];
        let value = previous === undefined ? goal : lerp(previous, goal, ease);
        if (value > 0.997) value = 1;
        if (value < 0.003) value = 0;
        hop.progress[index] = value;

        const order = (narrow && hop.reversed ? count - 1 - index : index) * 0.055;
        const raw = clamp((value - order) / (1 - (count - 1) * 0.055));
        const eased = smooth(raw);
        const landed = raw >= 1;
        land(panel, landed);
        if (!landed) allLanded = false;
        chip.style.visibility = raw > 0 && !landed ? 'visible' : 'hidden';
        if (raw <= 0 || landed) return;

        const a = source.getBoundingClientRect();
        const b = dock.getBoundingClientRect();
        const from: Point = [a.left + a.width / 2, exit - 32];
        const to: Point = [b.left + b.width / 2, b.top + b.height / 2];
        const [x, y] = dropPoint(from, to, eased);
        const scale = lerp(a.width / 52, b.width / hop.dockSize, eased);
        chip.style.transform = `translate(${x - 26}px,${y - 26}px) scale(${scale})`;
        /* Sale de detras del bloque: hasta librar su borde va por debajo. */
        chip.style.zIndex = y > exit + 27 ? '1' : '-1';
        chip.style.setProperty('--k', percent(eased));
        chip.style.setProperty('--d', percent(hop.fades ? 1 - clamp((eased - 0.6) / 0.4) : 1));
        strokeTrail(
          chip.dataset.color ?? INK[0],
          raw,
          (t) => dropPoint(from, to, t),
          smooth((raw - 0.45) / 0.55) * eased,
          eased,
        );
      });
      ctx.restore();

      if (allLanded && !hop.open) {
        hop.open = true;
        hop.onLanded?.(true);
      } else if (!allLanded && hop.open && goal < 0.9) {
        hop.open = false;
        hop.onLanded?.(false);
      }
    }
  };

  /* ----- Dibujo de los anillos ----- */
  const labelBox = (node: RingNode, side: Side): Box => {
    if (!node.labelWidth) {
      ctx.font = `500 ${narrow ? 12 : 13.5}px Rubik,sans-serif`;
      node.labelWidth = ctx.measureText(node.label).width / 2 + 3;
    }
    const half = node.labelWidth;
    const x =
      side === 'left'
        ? node.x - node.size - 8 - half
        : side === 'right'
          ? node.x + node.size + 8 + half
          : clamp(node.x, half + 6, width - half - 6);
    const y =
      side === 'below'
        ? node.y + node.size + 7
        : side === 'above'
          ? node.y - node.size - 22
          : node.y - 7;
    return [x - half, y, x + half, y + 15];
  };

  /* Cada nombre busca un lado libre de texto, de iconos y de otros nombres; si
     no lo hay, se oculta hasta que lo haya. */
  const placeLabels = (box: DOMRect, dt: number) => {
    if (!onRings) return;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const blocked: Box[] = narrow ? [[cx - 36, cy - 36, cx + 36, cy + 36]] : texts.map(boxOf);
    const active = focused >= 0 ? focused : highlighted;
    const related = linkedTo(active);
    const priority = (node: RingNode) =>
      node.index === active ? 0 : related.includes(node.index) ? 1 : 2;
    const visible = nodes.filter((node) => node.size > 9 && !node.travelling);
    const placed: Box[] = [];
    const sideLimit = narrow ? 4 : width / 2 - Math.min(width / 2 - 40, 770) - 2;

    for (const node of [...visible].sort((a, b) => priority(a) - priority(b) || a.index - b.index)) {
      if (narrow && priority(node) > 1) {
        node.labelFade = 0;
        continue;
      }
      const upper = node.y < cy;
      const options: Side[] =
        node.index < CATEGORY_COUNT
          ? upper
            ? ['below', 'above', 'right', 'left']
            : ['above', 'below', 'right', 'left']
          : upper
            ? ['above', 'below', 'left', 'right']
            : ['below', 'above', 'left', 'right'];
      const fits = (side: Side, margin: number) => {
        const label = labelBox(node, side);
        return (
          label[0] > sideLimit &&
          label[2] < width - sideLimit &&
          label[1] > box.top + (narrow ? 2 : ringMargin - 8) &&
          label[3] < box.bottom + (narrow ? 4 : 8 - ringMargin) &&
          !blocked.some((text) => overlaps(label, text, margin + (narrow ? 4 : 16))) &&
          !visible.some(
            (other) =>
              other !== node &&
              overlaps(
                label,
                [other.x - other.size, other.y - other.size, other.x + other.size, other.y + other.size],
                margin + 1,
              ),
          ) &&
          !placed.some((other) => overlaps(label, other, margin + 3))
        );
      };

      const stays = fits(node.side, 0);
      const next = stays ? node.side : options.find((side) => fits(side, 6));
      if (still) {
        node.side = next ?? node.side;
        node.labelFade = next ? 1 : 0;
      } else if (stays) {
        node.labelFade = Math.min(1, node.labelFade + dt / 0.12);
      } else {
        node.labelFade = Math.max(0, node.labelFade - dt / 0.07);
        if (!node.labelFade && next) node.side = next;
      }
      if (stays || node.labelFade > 0) placed.push(labelBox(node, node.side));
    }
    for (const node of nodes) if (!visible.includes(node)) node.labelFade = 0;
  };

  const linkCurve = (a: Point, b: Point, center: Point): Curve => {
    const bend = (from: Point, toward: Point, axis: 0 | 1) =>
      from[axis] - (center[axis] - from[axis]) * 0.12 + (toward[axis] - from[axis]) * 0.3;
    const curve: Curve = [bend(a, b, 0), bend(a, b, 1), bend(b, a, 0), bend(b, a, 1)];
    /* Al bajar, las curvas se van estirando en vertical con los iconos. */
    const straighten = clamp(descent * 1.5);
    if (straighten > 0) {
      const middle = (a[1] + b[1]) / 2;
      [a[0], middle, b[0], middle].forEach((value, i) => {
        curve[i] = lerp(curve[i], value, straighten);
      });
    }
    return curve;
  };

  const drawLink = (
    a: Point,
    b: Point,
    center: Point,
    { opacity, line, color, reach = 1, pulse }: {
      opacity: number;
      line: number;
      color: string;
      reach?: number;
      pulse?: number;
    },
  ) => {
    if (opacity < 0.02) return;
    const curve = linkCurve(a, b, center);
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...a);
    if (reach >= 1) ctx.bezierCurveTo(...curve, ...b);
    else for (let i = 1; i <= 24; i++) ctx.lineTo(...bezierPoint(a, curve, b, (reach * i) / 24));
    ctx.stroke();
    if (pulse !== undefined && !still && reach >= 1) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(...bezierPoint(a, curve, b, pulse % 1), line + 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /* Borra las lineas detras de los textos por los que pasa el recorrido, con borde
     difuminado. La sombra se dibuja desplazada: solo cuenta su halo. */
  const clearBehindText = () => {
    if (narrow) return;
    const far = 6000;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = ctx.shadowColor = '#000';
    ctx.shadowOffsetX = far * dpr;
    ctx.shadowBlur = 26 * dpr;
    for (const text of all('[data-journey-text]')) {
      const rect = text.getBoundingClientRect();
      ctx.fillRect(rect.left - 12 - far, rect.top - 8, Math.min(rect.width, 620) + 24, rect.height + 16);
    }
    ctx.restore();
  };

  const drawRings = (box: DOMRect, dt: number) => {
    if (!onRings) return;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const center: Point = [cx, cy];
    const active = focused >= 0 ? focused : highlighted;
    const enter = clamp((sceneTime - 0.5) / 0.9);

    LINKS.forEach(([p, q], index) => {
      const a = nodes[p];
      const b = nodes[q];
      const state = linkState[index];
      const fade = Math.min(a.linkFade, b.linkFade);
      drawLink([a.x, a.y], [b.x, b.y], center, {
        opacity: 0.34 * enter * Math.min(a.opacity, b.opacity) * fade,
        line: 1.2,
        color: LINK_COLOR,
      });
      if ((p === active || q === active) && (sceneTime > 0.55 || still)) {
        if (state.owner !== active) {
          state.owner = active;
          state.progress = 0;
          state.color = INK[nodes[active].kind];
        }
        const before = state.progress;
        state.progress = still ? 1 : Math.min(1, state.progress + dt / 0.55);
        state.opacity = 1;
        /* La linea, o el punto que la recorre, llega al icono de destino. */
        const pulse = (clock * 0.5 + index * 0.21) % 1;
        const arrives = state.progress >= 1 && (before < 1 || pulse < state.pulse);
        if (arrives && !still && descent < 0.02) {
          const reached = p === active ? q : p;
          glow?.touch(reached, focused >= 0);
          silk?.touch(reached);
          nodes[reached].size *= 1.07;
        }
        state.pulse = pulse;
      } else {
        state.opacity = still ? 0 : Math.max(0, state.opacity - dt / 0.22);
        if (!state.opacity) state.owner = -1;
      }
      if (state.opacity > 0) {
        const [from, to] = state.owner === q ? [b, a] : [a, b];
        drawLink([from.x, from.y], [to.x, to.y], center, {
          opacity: state.opacity * fade * (focused < 0 ? 0.5 : 1),
          line: 2.4,
          color: state.color,
          pulse: clock * 0.5 + index * 0.21,
          reach: 1 - (1 - state.progress) ** 3,
        });
      }
    });

    glow?.step(dt, (from, to, t) => {
      const a: Point = [from.x, from.y];
      const b: Point = [to.x, to.y];
      return bezierPoint(a, linkCurve(a, b, center), b, t);
    });
    glow?.drawThreads(ctx);
    drawDescentTrails();
    if (!narrow) clearBehindTitle(ctx, texts, 1.75);

    /* Los anillos van despues y por debajo: ya rodean el titular sin tocarlo, y no
       deben desvanecerse con las aristas. */
    ctx.globalCompositeOperation = 'destination-over';
    ctx.globalAlpha = 0.6 * enter;
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = RING_COLOR;
    for (const [rx, ry] of ringRadii(box)) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const angle = (i / 120) * TAU;
        const reach = narrow ? 1 : ringRadius(angle);
        ctx.lineTo(cx + Math.cos(angle) * rx * reach, cy + Math.sin(angle) * ry * reach);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    clearBehindText();
    if (narrow) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, TAU);
      ctx.fill();
      if (mark.naturalWidth) {
        const h = (54 * mark.height) / mark.width;
        ctx.drawImage(mark, cx - 27, cy - 27, 54, h);
      }
    }
  };

  /* Al entrar, un icono solo se ve cuando ya salio de la zona del texto. */
  const clearOfText = (node: RingNode, box: DOMRect): number => {
    if (!onRings || narrow) return 1;
    const title = texts[0].getBoundingClientRect();
    const distance = Math.hypot(
      (node.x - box.left - box.width / 2) / (title.width / 2 + 22),
      (node.y - box.top - box.height / 2) / Math.min(160, box.height * 0.25),
    );
    return smooth((distance - 0.94) / 0.16);
  };

  const drawNode = (node: RingNode, opacity: number) => {
    const { x, y, size, kind, fill } = node;
    const isFocused = focused === node.index;
    const color = INK[kind];
    const disc = () => {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
    };
    ctx.globalAlpha = opacity;
    ctx.shadowColor = 'rgba(11,46,84,.09)';
    ctx.shadowBlur = 14 * dpr;
    ctx.shadowOffsetY = 5 * dpr;
    ctx.fillStyle = '#fff';
    disc();
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = ctx.shadowOffsetY = 0;

    ctx.globalAlpha = opacity * (isFocused ? 1 : fill);
    ctx.fillStyle = isFocused ? color : VEIL[kind];
    disc();
    ctx.fill();

    ctx.globalAlpha = opacity;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = isFocused ? color : EDGE[kind];
    disc();
    ctx.stroke();

    const path = paths[node.icon];
    if (path) {
      const scale = (size * 0.6) / 12;
      ctx.globalAlpha = opacity * (isFocused ? 1 : lerp(0.68, 0.9, fill));
      ctx.save();
      ctx.translate(x - 12 * scale, y - 12 * scale);
      ctx.scale(scale, scale);
      ctx.lineWidth = 1.8 / Math.max(0.75, scale);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = isFocused ? '#fff' : color;
      ctx.stroke(path);
      ctx.restore();
    }

    const labelOpacity = node.labelOpacity * opacity * node.labelFade;
    if (labelOpacity >= 0.02) {
      const label = labelBox(node, node.side);
      ctx.globalAlpha = labelOpacity;
      ctx.font = `${isFocused ? 500 : 400} ${narrow ? 12 : 13.5}px Rubik,sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      const at: Point = [(label[0] + label[2]) / 2, label[1]];
      /* El contorno borra la linea que pasa detras en lugar de pintarla de
         blanco: detras puede haber color y se veria el halo. */
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeText(node.label, ...at);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = isFocused ? '#0b2342' : '#3b5269';
      ctx.fillText(node.label, ...at);
    }
    ctx.globalAlpha = 1;
  };

  const updateFocus = () => {
    if (onRings) {
      let hit = -1;
      for (const node of nodes) {
        if (
          !node.travelling &&
          node.opacity > 0.5 &&
          Math.hypot(pointer[0] - node.x, pointer[1] - node.y) < node.size + 9
        ) {
          hit = node.index;
        }
      }
      if (hit !== focused) {
        if (hit < 0) highlighted = focused;
        focused = hit;
        sinceHighlight = 0;
      }
      if (focused < 0 && sinceHighlight > 3.2 && !still) {
        highlighted = (highlighted + 5) % nodes.length;
        sinceHighlight = 0;
      }
    } else {
      focused = -1;
    }
    const cursor = focused >= 0 && focused < CATEGORY_COUNT ? 'pointer' : '';
    if (root.style.cursor !== cursor) root.style.cursor = cursor;
  };

  /* ----- Un cuadro ----- */
  let frame = 0;
  let previous = 0;
  const paint = (now: number) => {
    const dt = Math.min(0.033, (now - previous) / 1000);
    previous = now;
    const wasOnRings = onRings;
    onRings = (still ? stage : categoriesSection).getBoundingClientRect().bottom > 0;
    if (onRings && !wasOnRings) sceneTime = 0;
    sceneTime = still ? 9 : sceneTime + dt;
    sinceHighlight += dt;

    const speed = clamp((window.scrollY - lastScroll) / Math.max(1, dt * 1000) / 2, -1, 1);
    lastScroll = window.scrollY;
    scrollSpeed += (speed - scrollSpeed) * 0.08;
    if (!still) {
      clock += dt;
      if (focused < 0) spin += dt * (0.085 + scrollSpeed * 1.4);
    }

    const box = stage.getBoundingClientRect();
    updateFocus();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    moveNodes(box, dt);
    if (onRings && !still) stepDescent(dt);
    else {
      for (const node of nodes) {
        node.home = null;
        node.travelling = false;
        node.linkFade = 1;
        node.route = null;
      }
    }
    placeLabels(box, dt);
    first = false;
    drawRings(box, dt);
    glow?.paint();
    if (promises) {
      silk?.paint({
        stage: box,
        /* En celular los anillos van debajo del texto: el color empieza en el bloque. */
        top: (stage.parentElement ?? stage).getBoundingClientRect().top,
        bottom: promises.getBoundingClientRect().top,
        texts,
        points: nodes.map((node) => (node.travelling && node.home ? node.home : [node.x, node.y])),
        spin,
        dt,
      });
    }
    if (!still) stepHops(dt);
    for (const node of nodes) {
      if (node.opacity <= 0.02 || node.size <= 3 || node.travelling) continue;
      const visible = clearOfText(node, box);
      if (visible >= 0.02) drawNode(node, node.opacity * visible);
    }
  };
  const loop = (now: number) => {
    paint(now);
    frame = requestAnimationFrame(loop);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    previous = performance.now();
    frame = requestAnimationFrame(loop);
  };

  /* ----- Entrada ----- */
  listen('pointermove', (event) => {
    pointer[0] = event.clientX;
    pointer[1] = event.clientY;
  });
  listen('pointerdown', (event) => {
    pointer[0] = event.clientX;
    pointer[1] = event.clientY;
  });
  const leave = () => {
    pointer[0] = pointer[1] = -999;
  };
  document.addEventListener('pointerleave', leave);
  cleanups.push(() => document.removeEventListener('pointerleave', leave));

  const pick = (event: MouseEvent) => {
    if (narrow || focused < 0 || focused >= CATEGORY_COUNT) return;
    if ((event.target as Element).closest('a,button,input,select,[role="dialog"]')) return;
    onCategoryPick(CATEGORY_THEMES[focused].key);
  };
  root.addEventListener('click', pick);
  cleanups.push(() => root.removeEventListener('click', pick));

  const visibility = () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else start();
  };
  document.addEventListener('visibilitychange', visibility);
  cleanups.push(() => document.removeEventListener('visibilitychange', visibility));

  const resize = new ResizeObserver(measure);
  resize.observe(canvas);
  measure();

  /* `data-journey-active` es lo que esconde los iconos de los paneles hasta que
     llegan: sin motor no se pone, y la pagina se ve completa. */
  if (still) {
    onCategoriesLanded(true);
    onEcosystemLanded(true);
  } else {
    root.dataset.journeyActive = 'true';
  }

  /* Arranca ya, sin esperar a la tipografia: el fondo tiene que verse desde el
     principio. Al llegar la fuente se vuelven a medir los nombres. */
  let alive = true;
  document.fonts.ready.then(() => {
    if (!alive) return;
    measure();
  });
  start();

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    resize.disconnect();
    cleanups.forEach((cleanup) => cleanup());
    root.style.cursor = '';
    delete root.dataset.journeyActive;
  };
}
