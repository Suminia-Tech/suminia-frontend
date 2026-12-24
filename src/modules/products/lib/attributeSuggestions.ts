import type { ProductType } from '../model/product.types';

/* Las caracteristicas tecnicas que se esperan segun la categoria.

   El ejemplo generico —Material, Nitrilo— servia para un guante y no decia
   nada en un medicamento o en una camilla. Cada categoria propone las suyas:
   el proveedor las agrega con un clic y escribe solo el valor. Siguen siendo
   libres; esto es una sugerencia, no una lista cerrada. */

export interface AttributeSuggestion {
  key: string;
  example: string;
}

const MEDICAMENTOS: AttributeSuggestion[] = [
  { key: 'Condiciones de almacenamiento', example: 'Temperatura no mayor a 30 °C' },
  { key: 'Estabilidad', example: '24 horas después de reconstituido, entre 2 °C y 8 °C' },
  { key: 'Vía de administración', example: 'Intravenosa' },
  { key: 'Condiciones de transporte', example: 'Proteger de la luz y la humedad' },
  { key: 'Vigencia desde la fabricación', example: '24 meses' },
];

const DISPOSITIVOS: AttributeSuggestion[] = [
  { key: 'Clase de riesgo', example: 'IIa' },
  { key: 'Esterilidad', example: 'Estéril' },
  { key: 'Material', example: 'Nitrilo' },
  { key: 'Uso', example: 'Único uso' },
];

const ODONTOLOGIA: AttributeSuggestion[] = [
  { key: 'Material', example: 'Resina compuesta nanohíbrida' },
  { key: 'Tono o color', example: 'A2' },
  { key: 'Presentación', example: 'Jeringa de 4 g' },
  { key: 'Esterilidad', example: 'Estéril' },
];

const EQUIPOS: AttributeSuggestion[] = [
  { key: 'Garantía', example: '12 meses' },
  { key: 'Alimentación eléctrica', example: '110 V, 60 Hz' },
  { key: 'Instalación', example: 'Incluida' },
  { key: 'Mantenimiento', example: 'Preventivo semestral' },
];

const DIAGNOSTICO: AttributeSuggestion[] = [
  { key: 'Metodología', example: 'Inmunocromatografía' },
  { key: 'Equipos compatibles', example: 'Analizador automatizado' },
  { key: 'Número de pruebas', example: '25' },
  { key: 'Condiciones de almacenamiento', example: 'Entre 2 °C y 8 °C' },
];

const MOBILIARIO: AttributeSuggestion[] = [
  { key: 'Dimensiones', example: '190 × 90 × 50 cm' },
  { key: 'Materiales', example: 'Acero inoxidable' },
  { key: 'Capacidad de carga', example: '180 kg' },
  { key: 'Garantía', example: '12 meses' },
];

const DESINFECCION: AttributeSuggestion[] = [
  { key: 'Composición', example: 'Amonio cuaternario de quinta generación' },
  { key: 'Concentración', example: '0,5 %' },
  { key: 'Dilución', example: '1:100' },
  { key: 'Tiempo de contacto', example: '10 minutos' },
];

/* Por la categoria, que es mas precisa: equipos y mobiliario comparten tipo
   sanitario con los dispositivos pero piden otras caracteristicas. */
const BY_CATEGORY: Record<string, AttributeSuggestion[]> = {
  medicamentos: MEDICAMENTOS,
  'dispositivo-medico': DISPOSITIVOS,
  insumos: DISPOSITIVOS,
  'equipos-medicos': EQUIPOS,
  'diagnostico-laboratorio': DIAGNOSTICO,
  reactivos: DIAGNOSTICO,
  mobiliario: MOBILIARIO,
  desinfeccion: DESINFECCION,
  odontologia: ODONTOLOGIA,
};

/* Una categoria nueva cae en las de su tipo sanitario. */
const BY_TYPE: Record<ProductType, AttributeSuggestion[]> = {
  MEDICINE: MEDICAMENTOS,
  MEDICAL_DEVICE: DISPOSITIVOS,
  IN_VITRO_DIAGNOSTIC: DIAGNOSTICO,
  IN_VITRO_REAGENT: DIAGNOSTICO,
  HOUSEHOLD_HYGIENE: DESINFECCION,
  NO_SANITARY_AUTHORIZATION: DISPOSITIVOS,
};

export const attributeSuggestions = (
  categorySlug: string | undefined,
  type: ProductType | null,
): AttributeSuggestion[] =>
  (categorySlug && BY_CATEGORY[categorySlug]) || (type && BY_TYPE[type]) || DISPOSITIVOS;
