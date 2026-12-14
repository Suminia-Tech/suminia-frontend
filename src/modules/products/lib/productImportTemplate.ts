import type { ProductCategory } from '../model/product.types';
import {
  IMPORT_COLUMNS,
  IMPORT_EXAMPLES,
  MAX_IMPORT_ROWS,
  loadExcel,
  type ImportColumn,
} from './productImport';
import { PRODUCT_TYPE_OPTIONS } from './productTypes';
import { TAX_OPTIONS } from './tax';
import { CONTENT_UNITS, PACKAGING_SUGGESTIONS } from '@/shared/lib/units';

/* La plantilla de importacion, generada en el navegador.

   Se genera y no se sirve como archivo fijo porque la lista de categorias es
   la de Suminia en ese momento: un archivo estatico se quedaria con las de la
   fecha en que se hizo, y el proveedor elegiria una que ya no existe.

   Estructura de la hoja Productos:
     1  titulo
     2  como usarla
     3  encabezados          <- lo unico que el lector necesita encontrar
     4  ayuda por columna
     5-6 ejemplos            <- el lector los reconoce y los descarta
     7+ los productos del proveedor

   exceljs pesa cerca de un megabyte, de modo que se carga solo al pedir la
   plantilla o al leer un archivo, no con la pantalla. */

const HEADER_ROW = 3;
const HELP_ROW = 4;
const FIRST_EXAMPLE_ROW = 5;
export const FIRST_DATA_ROW = FIRST_EXAMPLE_ROW + IMPORT_EXAMPLES.length;
const LAST_DATA_ROW = FIRST_DATA_ROW + MAX_IMPORT_ROWS - 1;

/* Colores de la marca, en ARGB como los pide Excel. */
const THEME = 'FF077FAD';
const NAVY = 'FF0D2E5C';
const HELP_FILL = 'FFEAF4F9';
const EXAMPLE_FILL = 'FFFFF8E1';
const MUTED = 'FF5C6B7A';
const BORDER = 'FFD9E2EA';

const NUMBER_FORMAT: Record<ImportColumn['format'], string> = {
  text: '@',
  integer: '0',
  decimal: '0.##',
  money: '#,##0',
};

const columnLetter = (index: number): string => {
  let n = index;
  let letters = '';
  while (n > 0) {
    const rest = (n - 1) % 26;
    letters = String.fromCharCode(65 + rest) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
};

/* Los ejemplos dicen una categoria real: si la del ejemplo no existe, se toma
   la primera que no sea de medicamentos, que no piden CUM. */
const exampleCategory = (wanted: string, categories: ProductCategory[]): string => {
  const exact = categories.find((category) => category.name === wanted);
  if (exact) return exact.name;
  return categories.find((category) => category.productType !== 'MEDICINE')?.name ?? wanted;
};

export const buildImportTemplate = async (categories: ProductCategory[]): Promise<Blob> => {
  const { Workbook } = await loadExcel();
  const workbook = new Workbook();
  workbook.creator = 'Suminia';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Productos', {
    views: [{ state: 'frozen', ySplit: HELP_ROW }],
    properties: { defaultRowHeight: 20 },
  });

  const lastColumn = columnLetter(IMPORT_COLUMNS.length);

  /* --- Titulo e indicaciones --- */
  sheet.mergeCells(`A1:${lastColumn}1`);
  const title = sheet.getCell('A1');
  title.value = 'Suminia · Plantilla de importación de productos';
  title.font = { bold: true, size: 15, color: { argb: NAVY } };
  title.alignment = { vertical: 'middle' };
  sheet.getRow(1).height = 30;

  sheet.mergeCells(`A2:${lastColumn}2`);
  const intro = sheet.getCell('A2');
  intro.value =
    `Las filas ${FIRST_EXAMPLE_ROW} y ${FIRST_DATA_ROW - 1} son ejemplos y no se importan. ` +
    `Escribe o pega tus productos a partir de la fila ${FIRST_DATA_ROW}, uno por fila. ` +
    'Las columnas marcadas con * son obligatorias. Máximo ' +
    `${MAX_IMPORT_ROWS} productos por archivo.`;
  intro.font = { size: 11, color: { argb: MUTED } };
  intro.alignment = { vertical: 'middle', wrapText: true };
  sheet.getRow(2).height = 34;

  /* --- Encabezados, ayuda y formato de columna --- */
  const header = sheet.getRow(HEADER_ROW);
  const help = sheet.getRow(HELP_ROW);
  header.height = 34;
  help.height = 48;

  IMPORT_COLUMNS.forEach((column, i) => {
    const col = i + 1;
    sheet.getColumn(col).width = column.width;

    const headerCell = header.getCell(col);
    headerCell.value = column.required ? `${column.header} *` : column.header;
    headerCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: column.required ? NAVY : THEME } };
    headerCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true, indent: 1 };

    const helpCell = help.getCell(col);
    helpCell.value = column.help;
    helpCell.font = { size: 9, italic: true, color: { argb: MUTED } };
    helpCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HELP_FILL } };
    helpCell.alignment = { vertical: 'top', wrapText: true, indent: 1 };
    helpCell.border = { bottom: { style: 'thin', color: { argb: BORDER } } };
  });

  /* --- Ejemplos --- */
  IMPORT_EXAMPLES.forEach((example, e) => {
    const row = sheet.getRow(FIRST_EXAMPLE_ROW + e);
    IMPORT_COLUMNS.forEach((column, i) => {
      const cell = row.getCell(i + 1);
      const value = example[column.field];
      cell.value =
        column.field === 'category' && typeof value === 'string'
          ? exampleCategory(value, categories)
          : (value ?? null);
      cell.numFmt = NUMBER_FORMAT[column.format];
      cell.font = { italic: true, color: { argb: MUTED } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: EXAMPLE_FILL } };
      cell.border = { bottom: { style: 'thin', color: { argb: BORDER } } };
    });
    /* Una nota en la primera celda, para quien no leyo la fila 2. */
    row.getCell(1).note = 'Fila de ejemplo: no se importa.';
  });

  /* --- Listas desplegables ---
     Las opciones viven en la hoja Listas, visible y al final del libro, y cada
     desplegable apunta a su columna.

     Se probaron las otras dos formas y fallaron en Google Sheets, que es donde
     muchos proveedores abren el archivo: con la hoja de opciones oculta como
     `veryHidden`, Sheets la descarta y el desplegable sale vacio; con las
     opciones escritas en la validacion ("a,b,c"), no aparecia el desplegable.
     Una hoja visible la conservan Excel, Sheets y Numbers. */
  const listValues: Record<NonNullable<ImportColumn['list']>, string[]> = {
    categories: categories.map((category) => category.name),
    sanitaryTypes: PRODUCT_TYPE_OPTIONS.map((option) => option.label),
    tax: TAX_OPTIONS.map((option) => option.label),
    units: CONTENT_UNITS.map((unit) => unit.value),
    packaging: PACKAGING_SUGGESTIONS,
  };
  const listTitles: Record<NonNullable<ImportColumn['list']>, string> = {
    categories: 'Categorías',
    sanitaryTypes: 'Clasificación sanitaria',
    tax: 'IVA',
    units: 'Unidades de medida',
    packaging: 'Unidades de venta sugeridas',
  };
  const listKeys = Object.keys(listValues) as (keyof typeof listValues)[];
  /* Fila 1 para el titulo de cada lista; las opciones, desde la 2. */
  const listFormula = Object.fromEntries(
    listKeys.map((key, i) => {
      const letter = columnLetter(i + 1);
      const last = Math.max(listValues[key].length, 1) + 1;
      return [key, `Listas!$${letter}$2:$${letter}$${last}`];
    }),
  ) as Record<keyof typeof listValues, string>;

  /* Formato de las filas de datos. */
  for (let r = FIRST_DATA_ROW; r <= LAST_DATA_ROW; r += 1) {
    const row = sheet.getRow(r);
    IMPORT_COLUMNS.forEach((column, i) => {
      row.getCell(i + 1).numFmt = NUMBER_FORMAT[column.format];
    });
  }

  /* Una validacion por columna, declarada sobre el rango entero. No se asigna
     celda por celda: exceljs agrupa esas celdas ordenando las direcciones como
     texto —"B10" antes que "B7"— y escribia rangos superpuestos, un archivo
     mal formado que cada programa interpreta a su manera.

     Las sugerencias de empaque no cierran la lista —un producto puede venir en
     un envase nuevo—; la categoria, el IVA y la unidad si. */
  const validations = (sheet as unknown as {
    dataValidations: { add: (range: string, validation: object) => void };
  }).dataValidations;
  IMPORT_COLUMNS.forEach((column, i) => {
    if (!column.list) return;
    const letter = columnLetter(i + 1);
    const strict = column.list !== 'packaging';
    validations.add(`${letter}${FIRST_DATA_ROW}:${letter}${LAST_DATA_ROW}`, {
      type: 'list',
      allowBlank: true,
      formulae: [listFormula[column.list]],
      showErrorMessage: strict,
      errorStyle: 'stop',
      errorTitle: 'Valor no válido',
      error: 'Selecciona un valor de la lista.',
    });
  });

  /* --- Hoja de instrucciones --- */
  const guide = workbook.addWorksheet('Instrucciones');
  guide.getColumn(1).width = 30;
  guide.getColumn(2).width = 14;
  guide.getColumn(3).width = 90;

  const guideTitle = guide.getCell('A1');
  guideTitle.value = 'Cómo completar la plantilla';
  guideTitle.font = { bold: true, size: 15, color: { argb: NAVY } };
  guide.getRow(1).height = 30;

  const steps = [
    'Completa la hoja Productos con un producto por fila. Puedes copiar columnas completas desde tu propio archivo y pegarlas bajo el encabezado correspondiente.',
    'Cada fila crea el producto con su primera presentación. Las demás presentaciones, las imágenes y los documentos se agregan después desde Mis productos.',
    'Los productos se crean en borrador. Para publicarlos, envíalos a revisión de dirección técnica desde Mis productos.',
    'Los medicamentos se vinculan al catálogo del INVIMA mediante el CUM: el registro sanitario, el principio activo y la presentación se toman de ahí.',
    'Al pegar, usa la opción Pegar valores para conservar las listas desplegables de la plantilla.',
  ];
  steps.forEach((step, i) => {
    const row = guide.getRow(3 + i);
    row.getCell(1).value = `${i + 1}.`;
    row.getCell(1).alignment = { horizontal: 'right', vertical: 'top' };
    guide.mergeCells(3 + i, 2, 3 + i, 3);
    row.getCell(2).value = step;
    row.getCell(2).alignment = { wrapText: true, vertical: 'top' };
    row.height = 32;
  });

  const tableStart = 4 + steps.length;
  const tableHeader = guide.getRow(tableStart);
  ['Columna', 'Obligatoria', 'Indicaciones'].forEach((label, i) => {
    const cell = tableHeader.getCell(i + 1);
    cell.value = label;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME } };
    cell.alignment = { vertical: 'middle', indent: 1 };
  });
  tableHeader.height = 24;

  IMPORT_COLUMNS.forEach((column, i) => {
    const row = guide.getRow(tableStart + 1 + i);
    row.getCell(1).value = column.header;
    row.getCell(1).font = { bold: true };
    row.getCell(2).value = column.required ? 'Sí' : 'No';
    row.getCell(3).value = column.help;
    row.getCell(3).alignment = { wrapText: true, vertical: 'top' };
    [1, 2, 3].forEach((c) => {
      row.getCell(c).border = { bottom: { style: 'thin', color: { argb: BORDER } } };
      if (c !== 3) row.getCell(c).alignment = { vertical: 'top', indent: 1 };
    });
  });

  /* --- Hoja de listas, la ultima pestaña --- */
  const lists = workbook.addWorksheet('Listas');
  listKeys.forEach((key, i) => {
    const col = i + 1;
    lists.getColumn(col).width = 30;
    const title = lists.getCell(1, col);
    title.value = listTitles[key];
    title.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: THEME } };
    listValues[key].forEach((value, r) => {
      lists.getCell(r + 2, col).value = value;
    });
  });

  workbook.views = [{ x: 0, y: 0, width: 20000, height: 12000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
};

/* La descarga va por un enlace temporal, como los PDF de pedidos. */
export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
