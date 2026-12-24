import type { ProductDocumentType, ProductType, SanitaryRegime } from '../model/product.types';

/* Los grupos regulatorios. El proveedor no los ve como tales: elige una
   categoria, y cada categoria pertenece a uno —lo fija Suminia al crearla—. La
   ayuda es lo que aparece bajo la categoria elegida, para que sepa por que se
   le pide lo que se le pide. */
export const PRODUCT_TYPE_OPTIONS: { value: ProductType; label: string; help: string }[] = [
  {
    value: 'MEDICINE',
    label: 'Medicamento',
    help: 'Se elige del catálogo del INVIMA, y pide adjuntar el registro sanitario y la ficha técnica.',
  },
  {
    value: 'MEDICAL_DEVICE',
    label: 'Dispositivo médico',
    help: 'Pide registro sanitario, ficha técnica, marca y referencia, y admite el identificador UDI-DI.',
  },
  {
    value: 'IN_VITRO_DIAGNOSTIC',
    label: 'Reactivo de diagnóstico in vitro (RDIV)',
    help: 'Pide registro sanitario, ficha técnica, marca y referencia.',
  },
  {
    value: 'IN_VITRO_REAGENT',
    label: 'Reactivo in vitro (IV)',
    help: 'Pide registro sanitario, ficha técnica, marca y referencia.',
  },
  {
    value: 'HOUSEHOLD_HYGIENE',
    label: 'Producto de higiene doméstica',
    help: 'Pide notificación o registro sanitario, ficha técnica, marca y referencia.',
  },
  {
    value: 'NO_SANITARY_AUTHORIZATION',
    label: 'Producto que no requiere autorización sanitaria',
    help: 'No pide registro sanitario. Pide ficha técnica, marca y referencia.',
  },
];

/* Lo que se le dice al proveedor bajo la categoria que eligio. */
export const PRODUCT_TYPE_HELP = Object.fromEntries(
  PRODUCT_TYPE_OPTIONS.map((option) => [option.value, option.help]),
) as Record<ProductType, string>;

export const PRODUCT_TYPE_LABEL = Object.fromEntries(
  PRODUCT_TYPE_OPTIONS.map((option) => [option.value, option.label]),
) as Record<ProductType, string>;

export const DOCUMENT_LABEL: Record<ProductDocumentType, string> = {
  SANITARY_REGISTRATION: 'Registro sanitario',
  TECHNICAL_SHEET: 'Ficha técnica',
  CCAA: 'CCAA',
  SAFETY_DATA_SHEET: 'Ficha de datos de seguridad',
  STUDY: 'Estudio',
};

export const DOCUMENT_HELP: Record<ProductDocumentType, string> = {
  SANITARY_REGISTRATION: 'El certificado del INVIMA que respalda este dispositivo.',
  TECHNICAL_SHEET: 'La ficha del fabricante para esta referencia.',
  CCAA: 'Certificado de capacidad de almacenamiento y acondicionamiento.',
  SAFETY_DATA_SHEET:
    'La ficha de datos de seguridad (FDS) del fabricante. Aplica a medicamentos, reactivos y desinfectantes.',
  STUDY: 'Un estudio que respalda el producto.',
};

/* Los tipos de estudio. La misma lista que STUDY_TYPES del backend. */
export const STUDY_TYPE_OPTIONS = [
  { value: 'STABILITY', label: 'Estudio de estabilidad' },
  { value: 'CLINICAL', label: 'Estudio clínico' },
  { value: 'BIOEQUIVALENCE', label: 'Estudio de bioequivalencia' },
  { value: 'BIOCOMPATIBILITY', label: 'Estudio de biocompatibilidad' },
  { value: 'STERILIZATION', label: 'Validación de esterilización' },
  { value: 'PERFORMANCE', label: 'Estudio de desempeño' },
  { value: 'OTHER', label: 'Otro' },
] as const;

export const studyTypeLabel = (value: string | null | undefined): string =>
  STUDY_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? 'Estudio';

/* Los soportes que se exigen. Debe coincidir con requiredDocuments del
   backend, que es quien lo hace cumplir al enviar a revision: aqui solo sirve
   para pintar los huecos y no ofrecer un envio que va a acabar en 422.

   No todo producto de salud tiene registro sanitario ni ficha tecnica —un
   esparadrapo, una mesa auxiliar—. El registro se exige en un medicamento y
   donde el proveedor declaro un numero de registro; la ficha tecnica nunca. */
export const requiredDocuments = (
  type: ProductType,
  sanitaryRegistration: string | null,
): ProductDocumentType[] =>
  type === 'MEDICINE' || sanitaryRegistration?.trim() ? ['SANITARY_REGISTRATION'] : [];

/* Los que se ofrecen siempre en el modal, se exijan o no: el registro
   sanitario y la ficha tecnica se adjuntan si existen. */
export const OFFERED_DOCUMENTS: ProductDocumentType[] = [
  'SANITARY_REGISTRATION',
  'TECHNICAL_SHEET',
  'SAFETY_DATA_SHEET',
];

/* Un medicamento vital no disponible no tiene registro sanitario: lo que ocupa
   ese lugar es su autorizacion de importacion del INVIMA. Mismo soporte, otro
   nombre. */
export const documentLabel = (
  type: ProductDocumentType,
  sanitaryRegime?: SanitaryRegime | null,
): string =>
  type === 'SANITARY_REGISTRATION' && sanitaryRegime === 'MVND'
    ? 'Autorización de importación (MVND)'
    : DOCUMENT_LABEL[type];

export const documentHelp = (
  type: ProductDocumentType,
  sanitaryRegime?: SanitaryRegime | null,
): string =>
  type === 'SANITARY_REGISTRATION' && sanitaryRegime === 'MVND'
    ? 'La autorización del INVIMA para importar este medicamento vital no disponible.'
    : DOCUMENT_HELP[type];
