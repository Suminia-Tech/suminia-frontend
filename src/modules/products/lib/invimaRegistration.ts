import type { CatalogRegistration, ProductCategory } from '../model/product.types';
import { PRODUCT_TYPE_LABEL } from './productTypes';

/* Lo que se diligencia al elegir un registro de dispositivo medico, reactivo o
   producto de higiene en el buscador del INVIMA. Como en los medicamentos, es
   una sugerencia: el proveedor la ajusta despues. */

const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/* El INVIMA escribe el nombre como producto + marca + nombre generico, y a
   menudo sin espacios entre ellos: "DIGITAL THERMOMETERTERMÓMETRO DIGITAL",
   "CAMA HOSPITALARIA ... REPUESTOSCAMA HOSPITALARIA". Se separa por lo que se
   puede reconocer y se queda la parte en español. */
/* Solo palabras que no aparecen dentro de una española: MONITOR esta en
   MONITORES y TUBE en TUBERCULINA. */
const INGLES = [
  'THERMOMETER', 'GLOVES', 'GLOVE', 'SYRINGES', 'SYRINGE', 'NEEDLES', 'NEEDLE', 'CATHETER',
  'GAUZE', 'BANDAGE', 'SPHYGMOMANOMETER', 'SAMPLERS', 'DRESSING', 'ELECTRODES', 'SUTURE',
  'STETHOSCOPE',
];

const plano = (texto: string) => sinTildes(texto).toUpperCase();

const limpiarProducto = (producto: string, marca: string | null): string => {
  let texto = producto.replace(/\s+/g, ' ').trim();

  /* Ingles / español separados por barra: se queda lo de despues. */
  const barra = texto.split('/');
  if (barra.length === 2 && barra[1].trim().split(' ').length >= 2) texto = barra[1].trim();

  /* Una palabra inglesa pegada a la española: lo que sigue a la union. */
  for (const palabra of INGLES) {
    const union = new RegExp(`${palabra}(?=[A-ZÁÉÍÓÚÑ])`);
    const encontrada = union.exec(texto);
    if (encontrada) {
      const resto = texto.slice(encontrada.index + palabra.length).trim();
      if (resto.length >= 6) {
        texto = resto;
        break;
      }
    }
  }

  /* La marca pegada: lo de antes es el producto, lo de despues el generico.
     Se queda el generico si lo hay; si la marca cierra el texto, se quita. */
  /* Con menos de cuatro letras la marca aparece dentro de cualquier palabra:
     BD en ABDOMINAL. */
  if (marca && marca.length >= 4) {
    const indice = plano(texto).indexOf(plano(marca));
    const pegadaAntes = indice > 0 && texto[indice - 1] !== ' ';
    if (pegadaAntes) {
      const despues = texto.slice(indice + marca.length).trim();
      texto = despues.length >= 6 ? despues : texto.slice(0, indice).trim();
    }
  }

  /* Un texto que se repite pegado al final: "...REPUESTOSCAMA HOSPITALARIA". */
  const normal = plano(texto);
  for (let i = 1; i < texto.length - 5; i++) {
    if (texto[i - 1] === ' ' || texto[i] === ' ') continue;
    const cola = normal.slice(i);
    if (cola.length >= 6 && normal.startsWith(cola)) {
      texto = texto.slice(0, i).trim();
      break;
    }
  }

  return texto;
};

/* El nombre del registro, legible: "ALLMED GUANTES DE NITRILO PARA EXAMEN SIN
   POLVO" -> "Allmed guantes de nitrilo para examen sin polvo". Las palabras de
   la marca van con mayuscula inicial, como nombre propio, y los codigos con
   numeros (22G, 5ML) se dejan como vienen. */
export const nameFromRegistration = (registration: CatalogRegistration): string => {
  const producto = limpiarProducto(registration.producto, registration.marca);
  const deMarca = new Set(plano(registration.marca ?? '').split(/\s+/).filter((p) => p.length > 1));

  const palabras = producto.split(' ').map((palabra, indice) => {
    if (/\d/.test(palabra)) return palabra;
    const minuscula = palabra.toLowerCase();
    if (indice === 0 || deMarca.has(plano(palabra))) {
      return minuscula.charAt(0).toUpperCase() + minuscula.slice(1);
    }
    return minuscula;
  });

  /* El campo del nombre admite 255; un registro puede amparar una lista larga
     de productos. Se corta en una palabra completa. */
  let nombre = palabras.join(' ');
  if (nombre.length > 150) nombre = nombre.slice(0, 150).replace(/\s+\S*$/, '');
  return nombre.replace(/[\s,;:-]+$/, '');
};

/* El INVIMA escribe la clase de riesgo de dos formas: IIa e IIA. */
export const riskClass = (nivel: string | null): string | null =>
  nivel ? nivel.replace(/^II([AB])$/i, (_, letra: string) => `II${letra.toLowerCase()}`) : null;

/* Una descripcion formal con lo que dice el registro. */
export const describeFromRegistration = (
  name: string,
  registration: CatalogRegistration,
): string => {
  const partes: string[] = [];
  if (name.trim()) partes.push(`${name.trim()}.`);

  let clase = PRODUCT_TYPE_LABEL[registration.productType];
  if (registration.nivelRiesgo) clase += ` de clase de riesgo ${riskClass(registration.nivelRiesgo)}`;
  partes.push(`${clase}.`);

  const notificacion = /^NSO/i.test(registration.registroSanitario);
  partes.push(
    `${notificacion ? 'Notificación sanitaria obligatoria' : 'Registro sanitario'} ${registration.registroSanitario}.`,
  );
  if (registration.fabricante) {
    partes.push(`Fabricante: ${registration.fabricante.replace(/\.+$/, '')}.`);
  }
  return partes.join(' ');
};

/* La categoria comercial que corresponde al registro. Los reactivos y los
   productos de higiene tienen una sola; un dispositivo medico puede ser un
   insumo, un equipo, un mueble o un dispositivo especializado, y eso lo dice
   el sustantivo con que empieza su nombre, sin contar la marca: "Brazaletes
   para monitor de presion" es un brazalete, no un monitor. Lo que no encaja
   va a Dispositivos medicos. */
const POR_PALABRA: [string, RegExp][] = [
  ['odontologia', /^(dental|odontolog|endodon|ortodon|resina|amalgama|fresa)/],
  ['mobiliario', /^(cama|camilla|carro|mesa|silla|colchon|atril|biombo|cuna|lampara)/],
  [
    'equipos-medicos',
    /^(tensiometro|esfigmomanometro|termometro|pulsioximetro|oximetro|fonendoscopio|estetoscopio|monitor|nebulizador|glucometro|bascula|electrocardiograf|desfibrilador|ventilador|bomba|aspirador|equipo)/,
  ],
  [
    'insumos',
    /^(jeringa|aguja|guante|gasa|venda|aposito|esparadrapo|cateter|sonda|tapabocas|mascarilla|bata|gorro|algodon|sutura|lanceta|venoclisis|canula|bolsa)/,
  ],
];

const sustantivo = (registration: CatalogRegistration): string => {
  const deMarca = new Set(sinTildes(registration.marca ?? '').split(/\s+/));
  const palabras = sinTildes(nameFromRegistration(registration))
    .split(/[\s-]+/)
    .filter((palabra) => palabra.length > 2 && !deMarca.has(palabra));
  return palabras[0] ?? '';
};

const SLUG_POR_TIPO: Partial<Record<CatalogRegistration['productType'], string>> = {
  IN_VITRO_DIAGNOSTIC: 'diagnostico-laboratorio',
  IN_VITRO_REAGENT: 'diagnostico-laboratorio',
  HOUSEHOLD_HYGIENE: 'desinfeccion',
  MEDICAL_DEVICE: 'dispositivo-medico',
};

export const categoryForRegistration = (
  registration: CatalogRegistration,
  categories: ProductCategory[],
): ProductCategory | null => {
  const porSlug = (slug: string) => categories.find((category) => category.slug === slug);

  if (registration.productType === 'MEDICAL_DEVICE') {
    const texto = sustantivo(registration);
    for (const [slug, patron] of POR_PALABRA) {
      if (patron.test(texto) && porSlug(slug)) return porSlug(slug)!;
    }
  }

  const slug = SLUG_POR_TIPO[registration.productType];
  if (slug && porSlug(slug)) return porSlug(slug)!;

  const candidatas = categories.filter(
    (category) => category.productType === registration.productType,
  );
  return candidatas.length === 1 ? candidatas[0] : null;
};
