import type {
  CreateProductRequest,
  Product,
  ProductCategory,
  ProductType,
  TaxCategory,
} from '../model/product.types';
import { PRODUCT_TYPE_OPTIONS } from './productTypes';
import { TAX_OPTIONS } from './tax';
import { CONTENT_UNITS, normalizeUnit } from '@/shared/lib/units';

/* Importacion de productos desde Excel: las columnas de la plantilla y la
   lectura de lo que el proveedor devuelve.

   La plantilla y el lector comparten esta lista para que no puedan
   desacoplarse: el lector busca cada columna por su encabezado, no por su
   posicion, de modo que el proveedor puede reordenarlas o pegar las suyas en
   otro orden sin que el archivo deje de leerse.

   Una fila es un producto con su primera presentacion, igual que el formulario
   de alta. Las demas presentaciones, las imagenes y los documentos se agregan
   despues sobre el borrador. */

export type ImportField =
  | 'name'
  | 'category'
  | 'sanitaryType'
  | 'brand'
  | 'manufacturer'
  | 'reference'
  | 'sanitaryRegistration'
  | 'cum'
  | 'description'
  | 'tax'
  | 'packaging'
  | 'contentQuantity'
  | 'contentUnit'
  | 'variant'
  | 'price'
  | 'stock'
  | 'sku'
  | 'barcode';

export type ImportColumnFormat = 'text' | 'integer' | 'decimal' | 'money';

export interface ImportColumn {
  field: ImportField;
  header: string;
  required: boolean;
  /** Lo que se lee bajo el encabezado de la plantilla. */
  help: string;
  width: number;
  format: ImportColumnFormat;
  /** Lista desplegable de la plantilla. */
  list?: 'categories' | 'sanitaryTypes' | 'tax' | 'units' | 'packaging';
}

export const IMPORT_COLUMNS: ImportColumn[] = [
  {
    field: 'name',
    header: 'Nombre del producto',
    required: true,
    help: 'Nombre comercial con el que lo verá el comprador.',
    width: 34,
    format: 'text',
  },
  {
    field: 'category',
    header: 'Categoría',
    required: true,
    help: 'Selecciónala de la lista. Es la clasificación que ve el comprador.',
    width: 24,
    format: 'text',
    list: 'categories',
  },
  {
    field: 'sanitaryType',
    header: 'Clasificación sanitaria',
    required: false,
    help: 'Selecciónala de la lista. Define los documentos que se solicitan. Si se deja vacía, se toma la que propone la categoría.',
    width: 26,
    format: 'text',
    list: 'sanitaryTypes',
  },
  {
    field: 'brand',
    header: 'Marca',
    required: false,
    help: 'Opcional.',
    width: 18,
    format: 'text',
  },
  {
    field: 'manufacturer',
    header: 'Fabricante',
    required: false,
    help: 'Opcional.',
    width: 22,
    format: 'text',
  },
  {
    field: 'reference',
    header: 'Referencia o modelo',
    required: false,
    help: 'Opcional. Otra referencia corresponde a otro producto.',
    width: 20,
    format: 'text',
  },
  {
    field: 'sanitaryRegistration',
    header: 'Registro sanitario',
    required: false,
    help: 'Dispositivos e insumos. No aplica a medicamentos: se toma del INVIMA.',
    width: 24,
    format: 'text',
  },
  {
    field: 'cum',
    header: 'CUM',
    required: false,
    help: 'Obligatorio en medicamentos. Formato expediente-consecutivo.',
    width: 16,
    format: 'text',
  },
  {
    field: 'description',
    header: 'Descripción',
    required: false,
    help: 'Opcional.',
    width: 40,
    format: 'text',
  },
  {
    field: 'tax',
    header: 'IVA',
    required: true,
    help: 'Selecciónalo de la lista: IVA 19%, IVA 5%, excluido o exento de IVA.',
    width: 18,
    format: 'text',
    list: 'tax',
  },
  {
    field: 'packaging',
    header: 'Unidad de venta',
    required: true,
    help: 'Empaque en que se vende: caja, paquete, frasco, unidad.',
    width: 18,
    format: 'text',
    list: 'packaging',
  },
  {
    field: 'contentQuantity',
    header: 'Cantidad por unidad de venta',
    required: true,
    help: 'Número de unidades o contenido del empaque. Una pieza suelta: 1.',
    width: 18,
    format: 'decimal',
  },
  {
    field: 'contentUnit',
    header: 'Unidad de medida',
    required: true,
    help: 'Selecciónala de la lista.',
    width: 18,
    format: 'text',
    list: 'units',
  },
  {
    field: 'variant',
    header: 'Variante',
    required: false,
    help: 'Opcional. Talla, calibre u otro calificador.',
    width: 16,
    format: 'text',
  },
  {
    field: 'price',
    header: 'Precio sin IVA (COP)',
    required: true,
    help: 'Precio de la unidad de venta, sin IVA y sin puntos ni símbolos.',
    width: 18,
    format: 'money',
  },
  {
    field: 'stock',
    header: 'Inventario disponible',
    required: false,
    help: 'Unidades de venta disponibles. Si se deja vacío: 0.',
    width: 16,
    format: 'integer',
  },
  {
    field: 'sku',
    header: 'SKU',
    required: false,
    help: 'Opcional. Código interno de tu empresa.',
    width: 18,
    format: 'text',
  },
  {
    field: 'barcode',
    header: 'Código de barras',
    required: false,
    help: 'Opcional. EAN o GTIN.',
    width: 20,
    format: 'text',
  },
];

/* Los ejemplos de la plantilla. El lector los reconoce por el nombre y los
   descarta: si el proveedor los deja, no acaban publicados como productos
   suyos. */
export const IMPORT_EXAMPLES: Partial<Record<ImportField, string | number>>[] = [
  {
    name: 'Guantes de examen de nitrilo talla M',
    category: 'Insumos y dispositivos médicos',
    sanitaryType: 'Dispositivo médico',
    brand: 'Nipro',
    manufacturer: 'Nipro Medical Corporation',
    reference: 'GN-M-100',
    sanitaryRegistration: 'INVIMA 2019DM-0019872',
    description: 'Guantes de examen no estériles, libres de látex.',
    tax: 'IVA 19%',
    packaging: 'Caja',
    contentQuantity: 100,
    contentUnit: 'unidad',
    variant: 'Talla M',
    price: 32900,
    stock: 320,
    sku: 'GUA-NIT-M-100',
    barcode: '7701234567890',
  },
  {
    name: 'Tensiómetro digital de brazo',
    category: 'Equipos médicos y biomédicos',
    sanitaryType: 'Dispositivo médico',
    brand: 'Omron',
    manufacturer: 'Omron Healthcare',
    reference: 'HEM-7120',
    sanitaryRegistration: 'INVIMA 2015DM-0013456',
    tax: 'IVA 19%',
    packaging: 'Unidad',
    contentQuantity: 1,
    contentUnit: 'unidad',
    price: 186000,
    stock: 24,
  },
];

const EXAMPLE_NAMES = new Set(
  IMPORT_EXAMPLES.map((example) => normalizeText(String(example.name ?? ''))),
);

/* El tope protege al navegador y al proveedor: crear quinientos productos
   uno por uno ya toma un par de minutos. */
export const MAX_IMPORT_ROWS = 500;

/* ---------------------------------------------------------------------------
   Lectura
   --------------------------------------------------------------------------- */

/** Una fila tal como viene del archivo, con el numero de fila de Excel. */
export interface RawImportRow {
  rowNumber: number;
  values: Partial<Record<ImportField, string>>;
}

export interface ImportRow {
  rowNumber: number;
  name: string;
  categoryName: string;
  type: ProductType | null;
  /** El producto listo para enviar, salvo la presentacion del INVIMA. */
  payload: CreateProductRequest | null;
  /** El CUM que hay que resolver contra el maestro, si es un medicamento. */
  cum: string | null;
  errors: string[];
  /** Ya esta en el catalogo del proveedor: se omite sin tratarlo como error. */
  existing?: boolean;
}

/** Minusculas, sin tildes ni espacios sobrantes: para comparar lo escrito a mano. */
function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/* Encabezado de la plantilla, sin el asterisco de obligatorio. */
const HEADER_BY_TEXT = new Map(
  IMPORT_COLUMNS.map((column) => [normalizeText(column.header), column.field]),
);

const headerField = (text: string): ImportField | undefined =>
  HEADER_BY_TEXT.get(normalizeText(text.replace(/\*/g, '')));

/* Lo que exceljs devuelve en una celda depende de como se escribio: texto,
   numero, fecha, texto enriquecido si se pego con formato, o el resultado de
   una formula. Todo se reduce a texto aqui, y cada campo lo interpreta despues. */
const cellText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.richText)) {
      return (record.richText as { text?: string }[])
        .map((part) => part.text ?? '')
        .join('')
        .trim();
    }
    if ('result' in record) return cellText(record.result);
    if ('text' in record) return cellText(record.text);
  }
  return '';
};

export class ImportFileError extends Error {}

/* exceljs se publica en CommonJS, y segun quien lo empaquete la importacion
   dinamica entrega sus clases directamente o envueltas en `default`. Se acepta
   cualquiera de las dos para no depender de esa decision del empaquetador. */
type ExcelModule = typeof import('exceljs');

export const loadExcel = async (): Promise<ExcelModule> => {
  const mod = await import('exceljs');
  return (mod as unknown as { default?: ExcelModule }).default ?? mod;
};

/* Lee la primera hoja que tenga los encabezados de la plantilla. Se busca la
   fila de encabezados en vez de suponer su posicion: el proveedor puede borrar
   las filas de instrucciones o insertar otras encima. */
export const readImportFile = async (file: File): Promise<RawImportRow[]> => {
  if (!/\.xlsx$/i.test(file.name)) {
    throw new ImportFileError(
      'El archivo debe estar en formato Excel (.xlsx). Si tienes un .xls o un .csv, ábrelo en Excel y guárdalo como libro de Excel.',
    );
  }

  const { Workbook } = await loadExcel();
  const workbook = new Workbook();

  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new ImportFileError('No fue posible leer el archivo. Verifica que no esté dañado ni protegido con contraseña.');
  }

  for (const sheet of workbook.worksheets) {
    let headerRow = 0;
    let columns = new Map<number, ImportField>();

    for (let r = 1; r <= Math.min(sheet.rowCount, 30) && !headerRow; r += 1) {
      const found = new Map<number, ImportField>();
      sheet.getRow(r).eachCell((cell, col) => {
        const field = headerField(cellText(cell.value));
        if (field) found.set(col, field);
      });
      if ([...found.values()].includes('name')) {
        headerRow = r;
        columns = found;
      }
    }

    if (!headerRow) continue;

    const rows: RawImportRow[] = [];
    const helpTexts = new Set(IMPORT_COLUMNS.map((column) => normalizeText(column.help)));

    for (let r = headerRow + 1; r <= sheet.rowCount; r += 1) {
      const row = sheet.getRow(r);
      const values: Partial<Record<ImportField, string>> = {};
      let empty = true;

      columns.forEach((field, col) => {
        const text = cellText(row.getCell(col).value);
        if (text) {
          values[field] = text;
          empty = false;
        }
      });

      if (empty) continue;
      /* La fila de ayuda y los ejemplos de la plantilla no son productos. */
      const name = normalizeText(values.name ?? '');
      if (helpTexts.has(name) || EXAMPLE_NAMES.has(name)) continue;

      rows.push({ rowNumber: r, values });
    }

    return rows;
  }

  throw new ImportFileError(
    'El archivo no tiene los encabezados de la plantilla. Descarga la plantilla y pega tus productos en ella.',
  );
};

/* ---------------------------------------------------------------------------
   Validacion
   --------------------------------------------------------------------------- */

/* Cifras escritas a mano o pegadas desde otro sistema: "$ 32.900", "32,900",
   "1.250,50". En Colombia el punto separa miles y la coma decimales, pero lo
   pegado de un sistema en ingles viene al reves; se decide por la forma. */
export const parseNumber = (raw: string | undefined): number | null => {
  if (!raw) return null;
  let text = raw.replace(/[^\d.,-]/g, '');
  if (!text || text === '-') return null;

  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');

  if (lastDot >= 0 && lastComma >= 0) {
    /* El separador que aparece de ultimo es el decimal. */
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    text = text.split(thousands).join('').replace(decimal, '.');
  } else if (lastDot >= 0 || lastComma >= 0) {
    const separator = lastDot >= 0 ? '.' : ',';
    const groups = text.split(separator);
    const isGrouped = new RegExp(`^-?\\d{1,3}(\\${separator}\\d{3})+$`).test(text);
    /* Repetido, solo puede separar miles: "1.250.000", "1,250,000". Una sola
       vez se lee a la colombiana: el punto con tres cifras detras es de miles
       ("32.900") y la coma es decimal ("3,785" son tres litros y pico). */
    const isThousands = isGrouped && (groups.length > 2 || separator === '.');
    text = isThousands ? groups.join('') : text.replace(separator, '.');
  }

  const value = Number(text);
  return Number.isFinite(value) ? value : null;
};

/* Las clasificaciones retiradas se siguen leyendo: una plantilla descargada
   antes del cambio trae todavia esos textos. */
const TYPE_BY_TEXT = new Map<string, ProductType>([
  ...PRODUCT_TYPE_OPTIONS.map((option) => [normalizeText(option.label), option.value] as const),
  ...PRODUCT_TYPE_OPTIONS.map((option) => [normalizeText(option.value), option.value] as const),
  [normalizeText('Insumos hospitalarios'), 'MEDICAL_DEVICE'],
  [normalizeText('HOSPITAL_SUPPLY'), 'MEDICAL_DEVICE'],
  [normalizeText('Desinfectantes'), 'HOUSEHOLD_HYGIENE'],
  [normalizeText('DISINFECTANT'), 'HOUSEHOLD_HYGIENE'],
  [normalizeText('Reactivos y diagnóstico in vitro'), 'IN_VITRO_DIAGNOSTIC'],
]);

const TAX_BY_TEXT = new Map<string, TaxCategory>([
  ...TAX_OPTIONS.map((option) => [normalizeText(option.label), option.value] as const),
  ...TAX_OPTIONS.map((option) => [normalizeText(option.value), option.value] as const),
  ['19', 'IVA_19'],
  ['19%', 'IVA_19'],
  ['iva 19', 'IVA_19'],
  ['5', 'IVA_5'],
  ['5%', 'IVA_5'],
  ['iva 5', 'IVA_5'],
  ['0', 'EXCLUIDO'],
  ['excluido', 'EXCLUIDO'],
  ['exento', 'EXENTO'],
]);

/* La plantilla ofrece el nombre de la unidad ("Mililitro (mL)"); a mano se
   escribe el simbolo o la palabra. Las tres formas llevan al mismo valor. */
const UNIT_BY_LABEL = new Map(
  CONTENT_UNITS.map((unit) => [normalizeText(unit.label), unit.value]),
);

const resolveUnit = (raw: string): string =>
  UNIT_BY_LABEL.get(normalizeText(raw)) ?? normalizeUnit(raw);

/* El texto de cada fila se convierte en el mismo cuerpo que envia el
   formulario de alta, con los mismos controles. Lo que falla se reporta
   completo y no al primer error: corregir una fila de una vez es mas facil
   que volver a subir el archivo por cada campo. */
export const validateImportRows = (
  rows: RawImportRow[],
  categories: ProductCategory[],
): ImportRow[] => {
  const categoryByName = new Map(
    categories.map((category) => [normalizeText(category.name), category]),
  );

  return rows.map(({ rowNumber, values }) => {
    const errors: string[] = [];
    const text = (field: ImportField) => values[field]?.trim() ?? '';

    const name = text('name');
    if (!name) errors.push('Falta el nombre del producto.');
    else if (name.length > 255) errors.push('El nombre supera los 255 caracteres.');

    const categoryName = text('category');
    const category = categoryName ? categoryByName.get(normalizeText(categoryName)) : undefined;
    if (!categoryName) errors.push('Falta la categoría.');
    else if (!category) errors.push(`La categoría «${categoryName}» no existe en Suminia.`);

    /* La categoria es comercial; la clasificacion sanitaria, si viene, manda:
       "Insumos y dispositivos medicos" reune insumos y dispositivos. */
    const typeText = text('sanitaryType');
    const chosenType = typeText ? TYPE_BY_TEXT.get(normalizeText(typeText)) : undefined;
    if (typeText && !chosenType) errors.push(`La clasificación sanitaria «${typeText}» no es válida.`);
    const type = chosenType ?? category?.productType ?? null;
    const isMedicine = type === 'MEDICINE';

    const cum = text('cum');
    if (isMedicine && !cum) {
      errors.push('Los medicamentos requieren el CUM para vincularlos al catálogo del INVIMA.');
    }

    let taxCategory: TaxCategory | undefined;
    const taxText = text('tax');
    /* Obligatorio: deducirlo del tipo de producto acertaba en lo general,
       pero un insumo al 5 % o un medicamento gravado quedaba mal liquidado y
       se descubria en la revision, retrasando la aprobacion. */
    if (!taxText) {
      errors.push('Falta el IVA.');
    } else {
      taxCategory = TAX_BY_TEXT.get(normalizeText(taxText));
      if (!taxCategory) errors.push(`El IVA «${taxText}» no es válido.`);
    }

    const packaging = text('packaging');
    if (!packaging) errors.push('Falta la unidad de venta.');

    const contentQuantity = parseNumber(text('contentQuantity'));
    if (!text('contentQuantity')) errors.push('Falta la cantidad por unidad de venta.');
    else if (contentQuantity === null || contentQuantity <= 0)
      errors.push('La cantidad por unidad de venta debe ser un número mayor que cero.');

    const contentUnit = text('contentUnit') ? resolveUnit(text('contentUnit')) : '';
    if (!contentUnit) errors.push('Falta la unidad de medida.');

    const price = parseNumber(text('price'));
    if (!text('price')) errors.push('Falta el precio.');
    else if (price === null || price <= 0) errors.push('El precio debe ser un número mayor que cero.');

    const stockText = text('stock');
    const stock = stockText ? parseNumber(stockText) : 0;
    if (stock === null || stock < 0 || !Number.isInteger(stock)) {
      errors.push('El inventario debe ser un número entero, cero o mayor.');
    }

    const optional = (field: ImportField) => text(field) || undefined;

    const payload: CreateProductRequest | null =
      errors.length === 0 && category
        ? {
            categoryId: category.id,
            ...(type && { type }),
            name,
            description: optional('description'),
            brand: optional('brand'),
            manufacturer: optional('manufacturer'),
            reference: text('reference') || null,
            sanitaryRegistration: isMedicine ? null : text('sanitaryRegistration') || null,
            taxCategory,
            presentations: [
              {
                variant: optional('variant'),
                packaging,
                contentQuantity: contentQuantity as number,
                contentUnit,
                price: price as number,
                stock: stock as number,
                sku: optional('sku'),
                barcode: optional('barcode'),
              },
            ],
          }
        : null;

    return {
      rowNumber,
      name,
      categoryName: category?.name ?? categoryName,
      type,
      payload,
      cum: isMedicine && cum ? cum : null,
      errors,
    };
  });
};

/* ---------------------------------------------------------------------------
   Productos ya registrados

   El proveedor suele volver a subir el mismo archivo con productos nuevos al
   final. Sin este cruce, cada carga duplicaria los anteriores.

   Una fila es un producto ya registrado si su SKU coincide con el de alguna
   presentacion del catalogo, o si coinciden nombre, marca y referencia —que
   es lo que distingue un producto de otro, segun el formulario de alta—. Los
   ya registrados se omiten: la importacion solo crea, nunca modifica, porque
   cambiar un producto publicado puede devolverlo a revision y eso no debe
   pasar como efecto secundario de subir un archivo.

   Lo mismo dentro del archivo: una fila repetida es una novedad, porque
   crearia dos veces el mismo producto.
   --------------------------------------------------------------------------- */

const identityOf = (name: string, brand?: string | null, reference?: string | null) =>
  [name, brand ?? '', reference ?? ''].map(normalizeText).join('|');

const skuOf = (sku?: string | null) => (sku ? normalizeText(sku) : '');

export const markExistingRows = (rows: ImportRow[], products: Product[]): ImportRow[] => {
  const knownIdentities = new Set(
    products.map((product) => identityOf(product.name, product.brand, product.reference)),
  );
  const knownSkus = new Set(
    products.flatMap((product) =>
      product.presentations.map((presentation) => skuOf(presentation.sku)).filter(Boolean),
    ),
  );

  const seenIdentities = new Map<string, number>();
  const seenSkus = new Map<string, number>();

  return rows.map((row) => {
    if (!row.payload) return row;

    const identity = identityOf(row.payload.name, row.payload.brand, row.payload.reference);
    const sku = skuOf(row.payload.presentations[0]?.sku);

    if (knownIdentities.has(identity) || (sku && knownSkus.has(sku))) {
      return { ...row, payload: null, existing: true };
    }

    const repeatedRow = seenIdentities.get(identity) ?? (sku ? seenSkus.get(sku) : undefined);
    if (repeatedRow !== undefined) {
      return {
        ...row,
        payload: null,
        errors: [`Repite el producto de la fila ${repeatedRow}.`],
      };
    }

    seenIdentities.set(identity, row.rowNumber);
    if (sku) seenSkus.set(sku, row.rowNumber);
    return row;
  });
};
