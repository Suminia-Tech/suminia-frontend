import { isNarrow } from './math';

/* El fondo de la portada: polvo de galaxia de color claro que gira alrededor del
   titular, con hebras finas a lo largo de la espiral y pequeños puntos de luz.

   El color se apaga poco a poco hacia el titular —en ovalo, para que no se note
   un recuadro—, bajo la cabecera y sobre la fila de mensajes. Se dibuja con WebGL
   porque cada punto depende de varias capas de ruido; sin WebGL la portada queda
   en blanco y todo lo demas funciona igual. */

export interface GalaxyFrame {
  stage: DOMRect;
  /** Donde empieza y donde termina el color, en la ventana. */
  top: number;
  bottom: number;
  texts: HTMLElement[];
  dt: number;
}

export interface RingGalaxy {
  measure: () => void;
  paint: (frame: GalaxyFrame) => void;
  destroy: () => void;
}

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

/* Los tonos se mezclan en OKLab: en sRGB, el azul y el verde pasan por gris. */
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, narrow;
uniform vec4 ring;   /* centro y radios */
uniform vec4 title;  /* caja del titular, el texto y los botones */
uniform vec2 limits; /* arriba y abajo */

const vec3 BLUE = vec3(0.8761, -0.0411, -0.0436); /* #addff5 */
const vec3 GREEN = vec3(0.8906, -0.0618, 0.0103); /* #b2e9d5 */
const vec3 NAVY = vec3(0.8636, -0.0074, -0.0542); /* #bfd3f7 */
const vec3 WHITE = vec3(1., 0., 0.);
const vec3 STAR = vec3(.70, -.06, -.085);

vec3 toRgb(vec3 c) {
  float l = c.x + .3963377774 * c.y + .2158037573 * c.z;
  float m = c.x - .1055613458 * c.y - .0638541728 * c.z;
  float s = c.x - .0894841775 * c.y - 1.291485548 * c.z;
  l *= l * l; m *= m * m; s *= s * s;
  vec3 r = clamp(vec3(
    4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s), 0., 1.);
  return mix(12.92 * r, 1.055 * pow(r, vec3(1. / 2.4)) - .055, step(.0031308, r));
}
float ease(float k) { k = clamp(k, 0., 1.); return k * k * k * (k * (k * 6. - 15.) + 10.); }
float hash(vec2 p) {
  vec3 a = fract(vec3(p.xyx) * .1031);
  a += dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

/* Dos mallas de puntos que giran a distinto ritmo; cada uno titila por su cuenta. */
float stars(vec2 p) {
  float light = 0.;
  for (int i = 0; i < 2; i++) {
    float layer = float(i), size = mix(58., 34., layer);
    vec2 grid = turn(time * (.03 + .012 * layer)) * p / size, cell = floor(grid);
    float a = hash(cell + layer * 31.), b = hash(cell + 7.7 + layer * 9.);
    vec2 o = (fract(grid) - .5 - (vec2(a, b) - .5) * .7) * size;
    float radius = mix(.9, 1.7, hash(cell + 3.1));
    light += step(.5, hash(cell + 19.)) * exp(-dot(o, o) / (radius * radius))
           * (.55 + .45 * sin(time * (.6 + a) + b * 6.28));
  }
  return clamp(light, 0., 1.);
}

float awayFromTitle(vec2 p) {
  vec2 q = abs(p - (title.xy + title.zw) * .5) / ((title.zw - title.xy) * .5 * vec2(1.06, 1.12));
  float r = pow(pow(q.x, 2.4) + pow(q.y, 2.4), 1. / 2.4);
  return ease((r - .9) / mix(1.05, .6, narrow));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  /* Los bordes de arriba y abajo ondulan: rectos se leian como una franja. */
  float wave = (noise(vec2(p.x * .0022, time * .06)) - .5) * mix(110., 40., narrow);
  float edges = ease((p.y - limits.x + 6.) / (mix(150., 90., narrow) + wave))
              * ease((limits.y + 2. - p.y) / (mix(150., 100., narrow) - wave));
  vec3 color = WHITE;
  if (edges > .001) {
    vec2 v = (p - ring.xy) / ring.zw;
    float r = length(v) + .001, depth = log(r);
    vec2 arm = turn(time * .1 - 1.5 * depth + .18 * (noise(v * .9 + time * .02) - .5)) * v / r;

    /* Solo hebras finas: las anchas se leian como pliegues. */
    float threads = .4 * noise(arm * 24. + vec2(depth * 1.6, time * .04))
                  + .35 * noise(arm * 48. + vec2(depth * 2., -time * .05))
                  + .25 * noise(arm * 86. + vec2(depth * 2.4, time * .05));

    float side = .5 + .5 * dot(arm, vec2(.8415, .5403));
    vec3 tone = mix(NAVY, BLUE, smoothstep(0., .6, side));
    tone = mix(tone, GREEN, smoothstep(.45, 1., side) * .7);
    float fade = edges * awayFromTitle(p);
    color = mix(WHITE, tone, clamp(.56 + .62 * (threads - .5), 0., 1.) * fade);
    color = mix(color, STAR, stars(p - ring.xy) * fade * .55);
  }
  /* Trama minima: sin ella un degradado tan claro muestra escalones. */
  float dither = (hash(gl_FragCoord.xy + .37) + hash(gl_FragCoord.yx + 7.13) - 1.) / 255.;
  gl_FragColor = vec4(toRgb(color) + dither, 1.);
}`;

export function createRingGalaxy(canvas: HTMLCanvasElement, still: boolean): RingGalaxy | null {
  const context = canvas.getContext('webgl', { antialias: false });
  if (!context) return null;
  const gl = context;

  const shaders = ([[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const).map(
    ([type, source]) => {
      const shader = gl.createShader(type);
      if (shader) {
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
      }
      return shader;
    },
  );
  const program = gl.createProgram();
  if (!program || !shaders[0] || !shaders[1]) return null;
  shaders.forEach((shader) => shader && gl.attachShader(program, shader));
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  /* Un solo triangulo que cubre el lienzo. */
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: at('size'),
    time: at('time'),
    narrow: at('narrow'),
    ring: at('ring'),
    title: at('title'),
    limits: at('limits'),
  };

  /* No arranca en cero para que el primer cuadro ya tenga la espiral formada. */
  let time = 20;
  let blank = true;

  const measure = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const paint = ({ stage, top, bottom, texts, dt }: GalaxyFrame) => {
    if (bottom < 0) {
      if (!blank) gl.clear(gl.COLOR_BUFFER_BIT);
      blank = true;
      return;
    }
    blank = false;
    if (!still) time += dt;
    const rects = texts.map((text) => text.getBoundingClientRect());

    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.narrow, isNarrow() ? 1 : 0);
    gl.uniform4f(
      uniforms.ring,
      stage.left + stage.width / 2,
      stage.top + stage.height / 2,
      canvas.width * 0.4,
      stage.height * 0.5,
    );
    gl.uniform4f(
      uniforms.title,
      Math.min(...rects.map((rect) => rect.left)),
      Math.min(...rects.map((rect) => rect.top)),
      Math.max(...rects.map((rect) => rect.right)),
      Math.max(...rects.map((rect) => rect.bottom)),
    );
    gl.uniform2f(uniforms.limits, top, bottom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    measure,
    paint,
    destroy: () => {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      shaders.forEach((shader) => gl.deleteShader(shader));
    },
  };
}
