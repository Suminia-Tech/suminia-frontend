/* El nombre comercial y la marca que sugiere el registro del INVIMA.

   El campo `producto` del INVIMA junta marca, concentracion y forma
   farmaceutica en mayusculas: "MELFASEVEN® 50MG POLVO LIOFILIZADO PARA
   INYECCION". Para la ficha de venta sobra la forma, que ya se muestra aparte,
   y las mayusculas sostenidas se leen como un grito. De ahi sale "Melfaseven
   50 mg" como nombre y "Melfaseven" como marca.

   Es una sugerencia, no un dato protegido: el proveedor la corrige si su
   nombre comercial es otro. */

const UNIDADES = new Set([
  'mg', 'g', 'mcg', 'µg', 'ug', 'ml', 'l', 'ui', 'u', '%', 'meq', 'mmol', 'kg',
]);

const unidadDe = (token: string): string | null => {
  const limpio = token.toLowerCase().replace(/[.,]$/, '');
  return UNIDADES.has(limpio) ? (limpio === 'ui' ? 'UI' : limpio) : null;
};

const tieneNumero = (token: string) => /\d/.test(token);

/* "50MG" -> "50 mg"; "0,9%" -> "0,9 %"; "5MG/ML" -> "5 mg/ml". */
const concentracion = (token: string): string =>
  token
    .toLowerCase()
    .replace(/(\d)([a-zµ%]+)/g, (_, numero: string, unidad: string) =>
      `${numero} ${unidad === 'ui' ? 'UI' : unidad}`,
    );

/* Los conectores van en minuscula: "Cloruro de sodio", no "Cloruro De Sodio". */
const CONECTORES = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'con', 'en', 'para']);

const tipoTitulo = (palabra: string, indice: number): string => {
  const minuscula = palabra.toLowerCase();
  if (indice > 0 && CONECTORES.has(minuscula)) return minuscula;
  return minuscula.charAt(0).toUpperCase() + minuscula.slice(1);
};

/* La marca solo se sugiere cuando el INVIMA la marca como registrada (®, ™):
   un generico se llama por su principio activo y no tiene marca que copiar. */
export const suggestFromInvima = (
  producto: string,
): { name: string; brand: string } => {
  const registrada = /[®™]/.test(producto);
  const tokens = producto
    .replace(/[®™©]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  const primerNumero = tokens.findIndex(tieneNumero);
  const nombre = (primerNumero === -1 ? tokens : tokens.slice(0, primerNumero))
    .map(tipoTitulo)
    .join(' ');
  const marca = registrada ? nombre : '';

  if (primerNumero === -1) return { name: nombre, brand: marca };

  /* La concentracion: el primer numero y lo que lo sigue mientras sea otro
     numero, una unidad o el "+" de una combinacion. */
  const partes: string[] = [];
  for (const token of tokens.slice(primerNumero)) {
    if (tieneNumero(token)) partes.push(concentracion(token));
    else if (unidadDe(token)) partes.push(unidadDe(token) as string);
    else if (token === '+' || token === '/') partes.push(token);
    else break;
  }

  return { name: [nombre, ...partes].filter(Boolean).join(' '), brand: marca };
};

/* El dataset escribe sin tildes. En una descripcion que lee el comprador
   "solucion esteril" se ve descuidado, de modo que se restituyen las de las
   palabras que aparecen en las formas farmaceuticas y principios mas comunes. */
const TILDES: Record<string, string> = {
  solucion: 'solución', esteril: 'estéril', suspension: 'suspensión',
  inyeccion: 'inyección', emulsion: 'emulsión', dispersion: 'dispersión',
  locion: 'loción', inhalacion: 'inhalación', liberacion: 'liberación',
  capsula: 'cápsula', capsulas: 'cápsulas', granulos: 'gránulos',
  ovulo: 'óvulo', ovulos: 'óvulos', unguento: 'ungüento', oftalmica: 'oftálmica',
  oftalmico: 'oftálmico', otica: 'ótica', topica: 'tópica', topico: 'tópico',
  cutanea: 'cutánea', dermica: 'dérmica', subcutanea: 'subcutánea',
  acido: 'ácido', sodico: 'sódico', potasico: 'potásico', calcico: 'cálcico',
  melfalan: 'melfalán', acetaminofen: 'acetaminofén', cafeina: 'cafeína',
};

const enMinuscula = (texto: string): string =>
  texto
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((palabra) => TILDES[palabra] ?? palabra)
    .join(' ');

/* "MELFALAN CLORHIDRATO 56MG EQUIVALENTE A MELFALAN" -> "melfalán": la sal es
   como se dosifica, pero el principio activo es lo que sigue al "equivalente
   a". Se quitan ademas las cantidades, que ya van en el nombre comercial. */
/* Un texto del INVIMA para leerlo en una frase: minusculas, con tildes y la
   primera letra en mayuscula. */
export const readableFromInvima = (texto: string): string => {
  const legible = enMinuscula(texto);
  return legible.charAt(0).toUpperCase() + legible.slice(1);
};

const principio = (nombre: string): string => {
  const equivalente = nombre.split(/\s+EQUIVALENTE\s+A\s+/i);
  const base = equivalente[equivalente.length - 1];
  return enMinuscula(base.replace(/\S*\d\S*/g, ' '));
};

const enumerar = (items: string[]): string =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;

/* La descripcion estandarizada de un medicamento, armada con lo que ya dice
   el registro del INVIMA: principio activo, forma farmaceutica y registro
   sanitario. Igual que el nombre, es una sugerencia que el proveedor edita. */
export const describeFromInvima = (
  name: string,
  medicine: {
    principiosActivos: { nombre: string }[];
    formaFarmaceutica: string | null;
    registroSanitario: string;
  },
): string => {
  const principios = [
    ...new Set(medicine.principiosActivos.map((p) => principio(p.nombre)).filter(Boolean)),
  ];
  const partes: string[] = [];
  if (name.trim()) partes.push(`${name.trim()}.`);

  let frase = 'Medicamento';
  if (principios.length === 1) frase += ` cuyo principio activo es ${principios[0]}`;
  else if (principios.length > 1)
    frase += ` cuyos principios activos son ${enumerar(principios)}`;
  if (medicine.formaFarmaceutica)
    frase += `${principios.length ? ',' : ''} presentado en forma de ${enMinuscula(medicine.formaFarmaceutica)}`;
  partes.push(`${frase}.`);

  if (medicine.registroSanitario) partes.push(`Registro sanitario ${medicine.registroSanitario}.`);
  return partes.join(' ');
};

const sinTildes = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

/* De la unidad de referencia del INVIMA ("TABLETA RECUBIERTA", "VIAL DE 0.5
   ML", "CADA CAPSULA BLANDA") a la unidad en que se cuenta el contenido de la
   caja. Se busca la palabra que importa porque el dataset no sigue una norma.
   Si la presentacion se mide en mL o g —soluciones, cremas— manda esa. */
const UNIDADES_DE_CONTEO: [RegExp, string][] = [
  [/\bTABLETA/, 'tableta'],
  [/\bCOMPRIMIDO/, 'comprimido'],
  [/\bCAPSULA/, 'cápsula'],
  [/\bVIAL/, 'vial'],
  [/\bAMPOLL/, 'ampolla'],
  [/\bSOBRE/, 'sobre'],
  [/\bJERINGA/, 'jeringa prellenada'],
  [/\bOVULO/, 'óvulo'],
  [/\bSUPOSITORIO/, 'supositorio'],
  [/\bPARCHE/, 'parche'],
];

export const countingUnitFromInvima = (presentation: {
  unidad: string | null;
  unidadReferencia: string | null;
}): string => {
  const medida = sinTildes(presentation.unidad ?? '');
  if (medida === 'ML') return 'mL';
  if (medida === 'G') return 'g';
  const referencia = sinTildes(presentation.unidadReferencia ?? '');
  return UNIDADES_DE_CONTEO.find(([patron]) => patron.test(referencia))?.[1] ?? 'unidad';
};

/* "50 mg por vial", "500 mg + 65 mg por tableta recubierta". La cantidad sale
   de los principios activos y la base, de la unidad de referencia de la
   presentacion; sin base, se muestra solo la cantidad. */
export const strengthFromInvima = (
  principios: { cantidad: string | null; unidad: string | null }[],
  unidadReferencia: string | null,
): string => {
  const cantidades = principios
    .filter((p) => p.cantidad)
    .map((p) => `${Number(p.cantidad).toLocaleString('es-CO')} ${p.unidad ?? ''}`.trim());
  if (cantidades.length === 0) return '';

  const base = unidadReferencia
    ? enMinuscula(unidadReferencia.replace(/^CADA\s+/i, '').replace(/\s+CONTIENE\.?$/i, ''))
        .replace(/\bml\b/g, 'mL')
        .replace(/\.$/, '')
    : '';
  return base ? `${cantidades.join(' + ')} por ${base}` : cantidades.join(' + ');
};
