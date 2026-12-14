'use client';

import { useCallback, useRef, useState } from 'react';

import { extractAllFieldMessages, extractErrorMessage } from '@/shared/lib/apiError';

import {
  useCreateProductMutation,
  useLazyGetCatalogMedicineQuery,
  useLazyGetProductsQuery,
  useLazySearchCatalogMedicinesQuery,
} from '../api/productsApi';
import {
  ImportFileError,
  MAX_IMPORT_ROWS,
  markExistingRows,
  readImportFile,
  validateImportRows,
  type ImportRow,
} from '../lib/productImport';
import type { Product, ProductCategory } from '../model/product.types';

/* El recorrido de una importacion: leer el archivo, validar cada fila,
   vincular los medicamentos por su CUM y crear los productos.

   Se crean de uno en uno con el mismo endpoint del formulario de alta, y no
   con uno masivo: el backend aplica asi exactamente las mismas reglas, y un
   producto que falla no arrastra a los demas. El resultado se informa por
   fila. */

export type ImportPhase = 'select' | 'reading' | 'review' | 'importing' | 'done';

export interface ImportOutcome {
  rowNumber: number;
  name: string;
  ok: boolean;
  messages: string[];
}

const normalizeCum = (cum: string) => cum.replace(/\s+/g, '').toUpperCase();

export const useProductImport = (categories: ProductCategory[]) => {
  const [phase, setPhase] = useState<ImportPhase>('select');
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [outcomes, setOutcomes] = useState<ImportOutcome[]>([]);
  /* Cerrar el modal a mitad de camino detiene la creacion en la fila en curso. */
  const cancelled = useRef(false);

  const [searchCatalog] = useLazySearchCatalogMedicinesQuery();
  const [getCatalogMedicine] = useLazyGetCatalogMedicineQuery();
  const [createProduct] = useCreateProductMutation();
  const [getProducts] = useLazyGetProductsQuery();

  /* Todo el catalogo del proveedor, borradores incluidos, para no volver a
     crear lo que ya subio. El listado ya viene limitado a su empresa. */
  const fetchCatalog = useCallback(async (): Promise<Product[]> => {
    const all: Product[] = [];
    for (let page = 1; page <= 50; page += 1) {
      const response = await getProducts({ page, limit: 100 }).unwrap();
      all.push(...response.data.data);
      const total = response.data.meta?.totalCount ?? all.length;
      if (all.length >= total || response.data.data.length === 0) break;
    }
    return all;
  }, [getProducts]);

  /* Un CUM identifica una presentacion comercial. El buscador del maestro
     devuelve el medicamento que la contiene, y su detalle la presentacion. */
  const resolveCum = useCallback(
    async (cum: string) => {
      const wanted = normalizeCum(cum);
      const found = await searchCatalog(cum, true).unwrap();

      for (const medicine of found.data.slice(0, 3)) {
        const detail = await getCatalogMedicine(medicine.id, true).unwrap();
        const presentation = detail.data.presentations.find(
          (candidate) => normalizeCum(candidate.cum) === wanted,
        );
        if (presentation) return { medicineId: medicine.id, presentationId: presentation.id };
      }
      return null;
    },
    [searchCatalog, getCatalogMedicine],
  );

  const loadFile = useCallback(
    async (file: File) => {
      setFileName(file.name);
      setFileError(null);
      setPhase('reading');

      try {
        const raw = await readImportFile(file);
        if (raw.length === 0) {
          throw new ImportFileError(
            'El archivo no contiene productos. Agrégalos a partir de la primera fila después de los ejemplos.',
          );
        }
        if (raw.length > MAX_IMPORT_ROWS) {
          throw new ImportFileError(
            `El archivo contiene ${raw.length} productos. El máximo por importación es ${MAX_IMPORT_ROWS}: divídelo en varios archivos.`,
          );
        }

        /* Si el catalogo no se puede leer no se sigue: importar sin saber que
           ya existe es justo lo que duplica productos. */
        let catalog: Product[];
        try {
          catalog = await fetchCatalog();
        } catch {
          throw new ImportFileError(
            'No fue posible consultar tus productos registrados para evitar duplicados. Intenta de nuevo.',
          );
        }

        const validated = markExistingRows(validateImportRows(raw, categories), catalog);

        /* Cada CUM distinto se consulta una sola vez, aunque aparezca en
           varias filas. */
        const cums = [...new Set(validated.flatMap((row) => (row.payload && row.cum ? [row.cum] : [])))];
        const resolved = new Map<string, Awaited<ReturnType<typeof resolveCum>>>();
        await Promise.all(
          cums.map(async (cum) => {
            try {
              resolved.set(cum, await resolveCum(cum));
            } catch {
              resolved.set(cum, null);
            }
          }),
        );

        const linked = validated.map((row): ImportRow => {
          if (!row.payload || !row.cum) return row;
          const match = resolved.get(row.cum);
          if (!match) {
            return {
              ...row,
              payload: null,
              errors: [
                `El CUM ${row.cum} no corresponde a una presentación vigente del catálogo del INVIMA.`,
              ],
            };
          }
          return {
            ...row,
            payload: {
              ...row.payload,
              catalogMedicineId: match.medicineId,
              presentations: row.payload.presentations.map((presentation) => ({
                ...presentation,
                catalogPresentationId: match.presentationId,
              })),
            },
          };
        });

        setRows(linked);
        setPhase('review');
      } catch (error) {
        setFileError(
          error instanceof ImportFileError
            ? error.message
            : 'No fue posible procesar el archivo. Verifica que corresponda a la plantilla.',
        );
        setPhase('select');
      }
    },
    [categories, resolveCum, fetchCatalog],
  );

  const runImport = useCallback(async () => {
    const valid = rows.filter((row) => row.payload);
    cancelled.current = false;
    setProgress(0);
    setOutcomes([]);
    setPhase('importing');

    const results: ImportOutcome[] = [];
    for (const row of valid) {
      if (cancelled.current) break;
      try {
        await createProduct(row.payload!).unwrap();
        results.push({ rowNumber: row.rowNumber, name: row.name, ok: true, messages: [] });
      } catch (error) {
        const messages = extractAllFieldMessages(error);
        results.push({
          rowNumber: row.rowNumber,
          name: row.name,
          ok: false,
          messages:
            messages.length > 0
              ? messages
              : [extractErrorMessage(error, 'No fue posible crear el producto.')],
        });
      }
      setProgress(results.length);
    }

    setOutcomes(results);
    setPhase('done');
  }, [rows, createProduct]);

  const reset = useCallback(() => {
    cancelled.current = true;
    setPhase('select');
    setFileName('');
    setRows([]);
    setFileError(null);
    setProgress(0);
    setOutcomes([]);
  }, []);

  const cancel = useCallback(() => {
    cancelled.current = true;
  }, []);

  return {
    phase,
    fileName,
    rows,
    fileError,
    progress,
    outcomes,
    loadFile,
    runImport,
    reset,
    cancel,
  };
};
