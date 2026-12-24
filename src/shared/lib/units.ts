/* Unidades sugeridas para el contenido de un formato.

   Debe coincidir con la lista canonica del backend, que es quien normaliza al
   guardar: aqui solo se ofrecen como sugerencia para que el proveedor no tenga
   que inventarse la forma de escribirlas.

   Las mayusculas no son un capricho: en el SI el litro es "L" y el gramo es
   "g". Escribir "l" o "G" da una unidad distinta. */
/* Empaques que ya se usan en el catalogo, como sugerencia. Tampoco es una lista
   cerrada: un producto nuevo puede venir en un envase que no habiamos visto. */
export const PACKAGING_SUGGESTIONS = [
  'Unidad',
  'Caja',
  'Paquete',
  'Frasco',
  'Galón',
  'Rollo',
  'Kit',
  'Bolsa',
  'Garrafa',
  'Juego',
  'Ampolla',
  'Vial',
];

/* Se guarda el simbolo y se enseña el nombre.

   Las dos mitades de la lista no se pueden escribir igual: "unidad" y "par" son
   palabras, mientras que "mL" y "g" son simbolos del SI cuyas mayusculas son
   parte de la unidad —"l" no es litro y "G" no es gramo—. Puestos en crudo uno
   detras de otro, el desplegable parecia escrito sin criterio.

   Enseñando el nombre en el desplegable la lista se lee pareja, y el simbolo
   entre parentesis dice que es lo que se va a guardar. */
export interface ContentUnit {
  value: string;
  label: string;
}

export const CONTENT_UNITS: ContentUnit[] = [
  { value: 'unidad', label: 'Unidad' },
  { value: 'par', label: 'Par' },
  { value: 'prueba', label: 'Prueba' },
  { value: 'kit', label: 'Kit' },
  { value: 'juego', label: 'Juego' },
  { value: 'mL', label: 'Mililitro (mL)' },
  { value: 'L', label: 'Litro (L)' },
  { value: 'mg', label: 'Miligramo (mg)' },
  { value: 'g', label: 'Gramo (g)' },
  { value: 'kg', label: 'Kilogramo (kg)' },
  { value: 'cm', label: 'Centímetro (cm)' },
  { value: 'm', label: 'Metro (m)' },
];

/* En que se cuenta un medicamento: "Caja x 30 tabletas", "Caja x 1 vial".
   Para un medicamento el contenido no es una medida sino un numero de
   unidades, y estas son las que usa el sector. Se completan con mL y g para
   las soluciones y las cremas, que si se venden por volumen o por peso. */
export const MEDICINE_UNITS: ContentUnit[] = [
  { value: 'tableta', label: 'Tableta' },
  { value: 'cápsula', label: 'Cápsula' },
  { value: 'comprimido', label: 'Comprimido' },
  { value: 'vial', label: 'Vial' },
  { value: 'ampolla', label: 'Ampolla' },
  { value: 'sobre', label: 'Sobre' },
  { value: 'jeringa prellenada', label: 'Jeringa prellenada' },
  { value: 'óvulo', label: 'Óvulo' },
  { value: 'supositorio', label: 'Supositorio' },
  { value: 'parche', label: 'Parche' },
  { value: 'dosis', label: 'Dosis' },
  { value: 'mL', label: 'Mililitro (mL)' },
  { value: 'g', label: 'Gramo (g)' },
  { value: 'unidad', label: 'Unidad' },
];

/* Misma normalizacion que hace el backend al guardar. Aqui solo sirve para que
   la vista previa del nombre enseñe lo que de verdad se va a almacenar. */
const ALIASES: Record<string, string> = {
  und: 'unidad',
  uds: 'unidad',
  u: 'unidad',
  unidades: 'unidad',
  ml: 'mL',
  litro: 'L',
  litros: 'L',
  gramo: 'g',
  gramos: 'g',
  pruebas: 'prueba',
  pares: 'par',
  metro: 'm',
  metros: 'm',
  juegos: 'juego',
  tabletas: 'tableta',
  capsula: 'cápsula',
  capsulas: 'cápsula',
  cápsulas: 'cápsula',
  comprimidos: 'comprimido',
  viales: 'vial',
  ampollas: 'ampolla',
  ampolletas: 'ampolla',
  ampolleta: 'ampolla',
  sobres: 'sobre',
  'jeringas prellenadas': 'jeringa prellenada',
  ovulo: 'óvulo',
  ovulos: 'óvulo',
  óvulos: 'óvulo',
  supositorios: 'supositorio',
  parches: 'parche',
};

const BY_LOWERCASE = new Map(
  [...CONTENT_UNITS, ...MEDICINE_UNITS].map((unit) => [unit.value.toLowerCase(), unit.value]),
);

export const normalizeUnit = (unit: string): string => {
  const trimmed = unit.trim();
  if (!trimmed) return trimmed;

  const lower = trimmed.toLowerCase();
  return ALIASES[lower] ?? BY_LOWERCASE.get(lower) ?? trimmed;
};

/* Como se escribe el contenido: "Caja x 50 unidades", "Caja x 50 pares",
   "Frasco x 500 mL". Las palabras van en plural cuando son varias, y los
   simbolos del SI no cambian. "Caja x 50" a secas dejaba al comprador
   adivinando cincuenta de que. */
export const PLURALES: Record<string, string> = {
  unidad: 'unidades',
  par: 'pares',
  prueba: 'pruebas',
  kit: 'kits',
  juego: 'juegos',
  tableta: 'tabletas',
  cápsula: 'cápsulas',
  comprimido: 'comprimidos',
  vial: 'viales',
  ampolla: 'ampollas',
  sobre: 'sobres',
  'jeringa prellenada': 'jeringas prellenadas',
  óvulo: 'óvulos',
  supositorio: 'supositorios',
  parche: 'parches',
};


/* La cantidad con su unidad, para leerla suelta: "100 unidades", "1 par",
   "500 mL". A diferencia del nombre, aqui "unidad" si se escribe. */
export const cantidadConUnidad = (cantidad: string, unidad: string): string => {
  const numero = cantidad.trim();
  const medida = normalizeUnit(unidad);
  if (!numero) return '';
  if (!medida) return numero;
  const varias = Number(numero) !== 1;
  const palabra =
    medida === 'unidad' ? (varias ? 'unidades' : 'unidad') : varias ? (PLURALES[medida] ?? medida) : medida;
  return `${numero} ${palabra}`;
};

