import { isNarrow } from './math';

/* El fondo de la portada: pliegues de color claro que rodean el titular y giran
   con el anillo de dentro. Cuando una conexion llega a un icono, el pliegue se
   aviva a su alrededor.

   El color se apaga poco a poco hacia el titular —en ovalo, para que no se note
   un recuadro—, bajo la cabecera y sobre la fila de mensajes. Se dibuja con WebGL
   porque cada punto depende de varias capas de ruido; sin WebGL la portada queda
   en blanco y todo lo demas funciona igual. */

type Point = [number, number];

export interface SilkFrame {
  stage: DOMRect;
  /** Donde empieza y donde termina el color, en la ventana. */
  top: number;
  bottom: number;
  texts: HTMLElement[];
  /** La posicion de cada icono en su anillo. */
  points: Point[];
  spin: number;
  dt: number;
}

export interface RingSilk {
  measure: () => void;
  touch: (index: number) => void;
  paint: (frame: SilkFrame) => void;
  destroy: () => void;
}

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

/* Los tonos se mezclan en OKLab: en sRGB, el azul y el verde pasan por gris. */
const fragment = (count: number) => `
precision highp float;
uniform vec2 size;
uniform float time, spin, narrow;
uniform vec3 nodes[${count}]; /* x, y, pulso */
uniform vec4 ring;   /* centro y radios */
uniform vec4 title;  /* caja del titular, el texto y los botones */
uniform vec2 limits; /* arriba y abajo */

const vec3 BLUE = vec3(0.8761, -0.0411, -0.0436); /* #addff5 */
const vec3 GREEN = vec3(0.8906, -0.0618, 0.0103); /* #b2e9d5 */
const vec3 NAVY = vec3(0.8636, -0.0074, -0.0542); /* #bfd3f7 */
const vec3 WHITE = vec3(1., 0., 0.);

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
float cloud(vec2 p) { return .65 * noise(p) + .35 * noise(mat2(.8, .6, -.6, .8) * p * 1.9 + 11.); }

float awayFromTitle(vec2 p) {
  vec2 q = abs(p - (title.xy + title.zw) * .5) / ((title.zw - title.xy) * .5 * vec2(1.06, 1.12));
  float r = pow(pow(q.x, 2.4) + pow(q.y, 2.4), 1. / 2.4);
  return ease((r - .9) / mix(1.55, .75, narrow));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  /* Los bordes de arriba y abajo ondulan: rectos se leian como una franja. */
  float wave = (noise(vec2(p.x * .0022, time * .06)) - .5) * mix(110., 40., narrow);
  float edges = ease((p.y - limits.x + 6.) / (mix(215., 110., narrow) + wave))
              * ease((limits.y + 2. - p.y) / (mix(215., 120., narrow) - wave));
  vec3 color = WHITE;
  if (edges > .001) {
    float scale = mix(1., .6, narrow);
    vec2 u = p * .0024 / scale;
    vec2 near = p + (vec2(noise(u + vec2(time * .05, 3.)), noise(u + vec2(8., -time * .045))) - .5) * 150. * scale;

    vec2 v = (p - ring.xy) / ring.zw;
    float turn = spin + .9 * (1. - length(v));
    vec2 k = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * v;
    float a = cloud(k * mix(.95, .6, narrow) + vec2(time * .03, 5.));
    float b = cloud(k * mix(.8, .5, narrow) + 1.7 * a + vec2(9., -time * .035));
    float fold = .5 + .5 * sin(6.2832 * (b * 1.35 + a * .5));
    fold = fold * fold * (3. - 2. * fold);

    /* La cantidad de color es casi fija: los pliegues se leen sobre todo por el
       cambio de tono. Cuando dependian de la intensidad, el fondo iba de palido a
       fuerte segun el momento. */
    vec3 tone = mix(BLUE, GREEN, smoothstep(.25, .75, cloud(k * .8 + 17.) + (fold - .5) * .3));
    tone = mix(tone, NAVY, smoothstep(.52, .82, cloud(k * .95 + 31.)));
    float pulse = 0.;
    for (int i = 0; i < ${count}; i++) {
      vec2 o = (near - nodes[i].xy) / scale;
      pulse += nodes[i].z * exp(-dot(o, o) / 26000.);
    }
    color = mix(WHITE, tone, clamp(.72 + .26 * fold + .1 * pulse, 0., 1.) * edges * awayFromTitle(p));
  }
  /* Trama minima: sin ella un degradado tan claro muestra escalones. */
  float dither = (hash(gl_FragCoord.xy + .37) + hash(gl_FragCoord.yx + 7.13) - 1.) / 255.;
  gl_FragColor = vec4(toRgb(color) + dither, 1.);
}`;

export function createRingSilk(canvas: HTMLCanvasElement, count: number, still: boolean): RingSilk | null {
  const context = canvas.getContext('webgl', { antialias: false });
  if (!context) return null;
  const gl = context;

  const shaders = ([[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment(count)]] as const).map(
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
    spin: at('spin'),
    narrow: at('narrow'),
    nodes: at('nodes'),
    ring: at('ring'),
    title: at('title'),
    limits: at('limits'),
  };

  const goals = new Float32Array(count);
  const pulses = new Float32Array(count);
  const data = new Float32Array(count * 3);
  /* No arranca en cero para que el primer cuadro ya tenga pliegues formados. */
  let time = 20;
  let blank = true;

  const measure = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const paint = ({ stage, top, bottom, texts, points, spin, dt }: SilkFrame) => {
    if (bottom < 0) {
      if (!blank) gl.clear(gl.COLOR_BUFFER_BIT);
      blank = true;
      return;
    }
    blank = false;
    if (!still) time += dt;
    points.forEach(([x, y], index) => {
      goals[index] *= Math.exp(-dt * 1.1);
      pulses[index] += (goals[index] - pulses[index]) * Math.min(1, dt * 3);
      data.set([x, y, pulses[index]], index * 3);
    });
    const rects = texts.map((text) => text.getBoundingClientRect());

    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.spin, spin);
    gl.uniform1f(uniforms.narrow, isNarrow() ? 1 : 0);
    gl.uniform3fv(uniforms.nodes, data);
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
    touch: (index) => {
      goals[index] = 1;
    },
    destroy: () => {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      shaders.forEach((shader) => gl.deleteShader(shader));
    },
  };
}
