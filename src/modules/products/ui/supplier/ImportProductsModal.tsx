'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Download,
  FileText,
  Grid,
  UploadCloud,
} from 'react-feather';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import { FormSteps } from '@/shared/ui';

import { useGetCategoriesQuery } from '../../api/productsApi';
import { useProductImport } from '../../hooks/useProductImport';
import { MAX_IMPORT_ROWS, type ImportRow } from '../../lib/productImport';
import { buildImportTemplate, downloadBlob } from '../../lib/productImportTemplate';
import { composePresentationName } from '../../lib/presentationName';
import { formatPrice } from '../../lib/productLabels';

/* Importar productos desde Excel.

   Cuatro pasos en el mismo dialogo, con su franja de avance: descargar la
   plantilla, cargar el archivo, revisar fila por fila lo que se va a crear, y
   la importacion con su resultado. La revision existe para que nada se cree a ciegas: el proveedor
   ve que filas tienen novedades antes de confirmar, y decide si corrige el
   archivo o importa las que estan listas.

   Sigue la estructura de los modales del panel: cabecera vacia para el boton
   de cierre, contenido en el cuerpo y acciones en el pie fijo. */

interface ImportProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const presentationOf = (row: ImportRow): string => {
  const presentation = row.payload?.presentations[0];
  if (!presentation) return '';
  return composePresentationName({
    packaging: presentation.packaging,
    contentQuantity: String(presentation.contentQuantity),
    contentUnit: presentation.contentUnit,
    variant: presentation.variant,
  });
};

const STEPS = [
  { id: 'plantilla', label: 'Plantilla' },
  { id: 'cargar', label: 'Cargar archivo' },
  { id: 'validar', label: 'Validar información' },
  { id: 'importar', label: 'Importar' },
];

const plural = (count: number, singular: string, pluralForm: string) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

const ImportProductsModal = ({ isOpen, onClose }: ImportProductsModalProps) => {
  const {
    data: categoriesData,
    isLoading: loadingCategories,
    isError: categoriesFailed,
    refetch: refetchCategories,
  } = useGetCategoriesQuery();
  const categories = categoriesData?.data ?? [];
  /* Sin categorias la plantilla sale con el desplegable vacio y el archivo no
     se puede validar: ninguna fila encontraria la suya. Mejor no ofrecer ni
     la descarga ni la carga hasta tenerlas. */
  const categoriesMissing = !loadingCategories && categories.length === 0;

  const importer = useProductImport(categories);
  const { phase, rows, outcomes } = importer;

  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setDragging] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [templateError, setTemplateError] = useState<string | null>(null);
  /* Suminia aun no comercializa productos con cadena de frio. En el alta
     individual se pregunta producto por producto; aqui se declara una vez por
     el archivo, porque la unica respuesta que permite continuar es "no". */
  const [declaredTemperature, setDeclaredTemperature] = useState(false);

  /* La plantilla y la carga son dos pasos de la misma fase del importador:
     el archivo aun no se ha leido. Se separan para que el primero sea solo
     la plantilla, que es lo que hay que hacer antes de todo. */
  const [onUpload, setOnUpload] = useState(false);
  const stepIndex =
    phase === 'select' ? (onUpload ? 1 : 0)
    : phase === 'reading' ? 1
    : phase === 'review' ? 2
    : 3;

  const validRows = rows.filter((row) => row.payload);
  const invalidRows = rows.filter((row) => !row.payload && !row.existing);
  /* Lo que ya esta en el catalogo: no es un error, es la carga de ayer. */
  const existingRows = rows.filter((row) => row.existing);
  const created = outcomes.filter((outcome) => outcome.ok);
  const failed = outcomes.filter((outcome) => !outcome.ok);

  const close = () => {
    importer.cancel();
    onClose();
  };

  const downloadTemplate = async () => {
    setDownloading(true);
    setTemplateError(null);
    try {
      const blob = await buildImportTemplate(categories);
      downloadBlob(blob, 'Plantilla de productos - Suminia.xlsx');
    } catch {
      setTemplateError('No fue posible generar la plantilla. Intenta de nuevo.');
    } finally {
      setDownloading(false);
    }
  };

  const pickFile = (file: File | undefined) => {
    if (!file || loadingCategories || categoriesMissing) return;
    setDeclaredTemperature(false);
    void importer.loadFile(file);
  };

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    pickFile(event.target.files?.[0]);
    /* Se vacia para que volver a elegir el mismo archivo, ya corregido,
       dispare otra vez la lectura. */
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0]);
  };

  const chooseAnother = () => {
    importer.reset();
    setDeclaredTemperature(false);
    setOnUpload(true);
  };

  return (
    <Modal
      className='add-address-modal import-products-modal modal-sticky-footer'
      centered
      scrollable
      isOpen={isOpen}
      toggle={phase === 'importing' ? undefined : close}
      backdrop={phase === 'importing' ? 'static' : true}
    >
      <ModalHeader toggle={phase === 'importing' ? undefined : close}></ModalHeader>

      <ModalBody>
        <div className='box-head'>
          <h3>Importar productos</h3>
        </div>
        <p className='font-light import-intro'>
          Crea varios productos a la vez desde un archivo de Excel. Quedan en borrador
          hasta que los envíes a revisión de dirección técnica.
        </p>

        <FormSteps steps={STEPS} current={stepIndex} />

        {categoriesMissing && (
          <div className='alert alert-danger d-flex flex-wrap gap-2 align-items-center'>
            <AlertCircle size={18} className='flex-shrink-0' />
            <span className='flex-grow-1'>
              {categoriesFailed
                ? 'No fue posible cargar las categorías de Suminia. Sin ellas no se puede generar la plantilla ni validar el archivo.'
                : 'Suminia no tiene categorías disponibles. Sin ellas no se puede generar la plantilla ni validar el archivo.'}
            </span>
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm'
              onClick={() => void refetchCategories()}
            >
              Reintentar
            </button>
          </div>
        )}

        {stepIndex === 0 && (
          <div className='import-template'>
            <Grid size={28} className='import-template-icon' />
            <h4>Descarga la plantilla de productos</h4>
            <p className='font-light'>
              Completa la información de tu portafolio en el formato establecido por
              Suminia: un producto por fila, a partir de la fila 7. Si ya tienes un
              listado en Excel, copia sus columnas bajo el encabezado correspondiente.
            </p>

            <div className='document-slots'>
              <div className='document-slot is-filled'>
                <span className='document-slot-icon'>
                  <FileText size={18} />
                </span>
                <div className='document-slot-text'>
                  <strong>Plantilla de productos - Suminia.xlsx</strong>
                  <small className='font-light'>
                    Incluye instrucciones, ejemplos de diligenciamiento, listas
                    desplegables y validaciones básicas.
                  </small>
                </div>
                <button
                  type='button'
                  className='btn btn-outline-secondary btn-sm btn-with-icon'
                  onClick={downloadTemplate}
                  disabled={downloading || loadingCategories || categoriesMissing}
                >
                  <Download size={14} />
                  {downloading ? 'Generando...' : 'Descargar'}
                </button>
              </div>
            </div>
            {templateError && <small className='text-danger d-block mt-2'>{templateError}</small>}
          </div>
        )}

        {stepIndex === 1 && phase !== 'review' && (
          <>
            <div
              className={`import-dropzone${isDragging ? ' is-dragging' : ''}${phase === 'reading' ? ' is-busy' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              {phase === 'reading' ? (
                <>
                  <span className='spinner-border spinner-border-sm text-secondary' role='status' />
                  <strong>Validando {importer.fileName}</strong>
                  <small className='font-light'>
                    Se revisa cada fila y se vinculan los medicamentos al catálogo del INVIMA.
                  </small>
                </>
              ) : (
                <>
                  <UploadCloud size={28} className='import-dropzone-icon' />
                  <strong>Arrastra aquí la plantilla diligenciada</strong>
                  <small className='font-light'>
                    Formato .xlsx, hasta {MAX_IMPORT_ROWS} productos por archivo.
                  </small>
                  <button
                    type='button'
                    className='btn btn-primary btn-sm'
                    onClick={() => inputRef.current?.click()}
                    disabled={loadingCategories || categoriesMissing}
                  >
                    Seleccionar archivo
                  </button>
                </>
              )}
            </div>
            {importer.fileError && (
              <div className='alert alert-danger mt-3 mb-0 d-flex gap-2 align-items-start'>
                <AlertCircle size={18} className='flex-shrink-0 mt-1' />
                <span>{importer.fileError}</span>
              </div>
            )}
          </>
        )}

        {phase === 'review' && (
          <>
            <div className='document-slot is-filled import-file'>
              <span className='document-slot-icon'>
                <FileText size={20} />
              </span>
              <div className='document-slot-text'>
                <strong>{importer.fileName}</strong>
                <small className='font-light'>
                  {plural(rows.length, 'producto leído', 'productos leídos')}
                </small>
              </div>
              <div className='import-summary'>
                <span className='status-pill status-success'>
                  {plural(validRows.length, 'listo', 'listos')}
                </span>
                {invalidRows.length > 0 && (
                  <span className='status-pill status-danger'>
                    {plural(invalidRows.length, 'con novedades', 'con novedades')}
                  </span>
                )}
                {existingRows.length > 0 && (
                  <span className='status-pill status-muted'>
                    {plural(existingRows.length, 'ya registrado', 'ya registrados')}
                  </span>
                )}
              </div>
            </div>

            {existingRows.length > 0 && (
              <div className='alert alert-info'>
                {existingRows.length === 1
                  ? 'Un producto del archivo ya está registrado en tu catálogo y se omitirá.'
                  : `${existingRows.length} productos del archivo ya están registrados en tu catálogo y se omitirán.`}{' '}
                La importación solo crea productos nuevos: para modificar el precio o el
                inventario de uno existente, edítalo desde Mis productos.
              </div>
            )}

            {invalidRows.length > 0 && (
              <div className='alert alert-warning'>
                {validRows.length > 0
                  ? 'Las filas con novedades no se importarán. Corrígelas en el archivo y súbelo de nuevo, o importa ahora las que están listas.'
                  : 'Ninguna fila está lista para importarse. Corrige las novedades en el archivo y súbelo de nuevo.'}
              </div>
            )}

            <div className='import-table catalog-table-scroll'>
              <table className='catalog-table'>
                <thead>
                  <tr>
                    <th className='col-row'>Fila</th>
                    <th>Producto</th>
                    <th>Presentación</th>
                    <th className='text-end'>Precio</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Primero lo que hay que corregir, que es lo que el
                      proveedor viene a mirar; al final lo ya registrado, que
                      no requiere nada de el. */}
                  {[...invalidRows, ...validRows, ...existingRows].map((row) => (
                    <tr
                      key={row.rowNumber}
                      className={
                        row.payload ? undefined : row.existing ? 'is-existing' : 'has-errors'
                      }
                    >
                      <td className='col-row font-light'>{row.rowNumber}</td>
                      <td>
                        <strong className='d-block'>{row.name || 'Sin nombre'}</strong>
                        <small className='font-light'>
                          {row.categoryName || 'Sin categoría'}
                          {row.type === 'MEDICINE' && row.payload && ' · Vinculado al INVIMA'}
                        </small>
                        {row.errors.length > 0 && (
                          <ul className='import-errors'>
                            {row.errors.map((message) => (
                              <li key={message}>{message}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                      <td>{presentationOf(row) || <span className='font-light'>—</span>}</td>
                      <td className='text-end'>
                        {row.payload ? (
                          formatPrice(row.payload.presentations[0].price)
                        ) : (
                          <span className='font-light'>—</span>
                        )}
                      </td>
                      <td>
                        {row.payload ? (
                          <span className='status-pill status-success'>Listo</span>
                        ) : row.existing ? (
                          <span className='status-pill status-muted'>Ya registrado</span>
                        ) : (
                          <span className='status-pill status-danger'>Con novedades</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {validRows.length > 0 && (
              <div className='form-check import-declaration'>
                <input
                  id='import-temperature'
                  type='checkbox'
                  className='form-check-input'
                  checked={declaredTemperature}
                  onChange={(event) => setDeclaredTemperature(event.target.checked)}
                />
                <label className='form-check-label' htmlFor='import-temperature'>
                  Declaro que ninguno de estos productos requiere condiciones especiales de
                  temperatura para su almacenamiento o transporte.
                  <small className='font-light d-block'>
                    Suminia aún no comercializa productos de cadena de frío ni de temperatura
                    controlada.
                  </small>
                </label>
              </div>
            )}
          </>
        )}

        {phase === 'importing' && (
          <div className='import-progress'>
            <span className='spinner-border text-secondary' role='status' />
            <strong>
              Creando productos: {importer.progress} de {validRows.length}
            </strong>
            <div
              className='import-progress-bar'
              role='progressbar'
              aria-valuemin={0}
              aria-valuemax={validRows.length}
              aria-valuenow={importer.progress}
            >
              <span style={{ width: `${(importer.progress / Math.max(validRows.length, 1)) * 100}%` }} />
            </div>
            <small className='font-light'>No cierres esta ventana hasta que finalice el proceso.</small>
          </div>
        )}

        {phase === 'done' && (
          <>
            <div className={`import-result${created.length === 0 ? ' is-empty' : ''}`}>
              {created.length > 0 ? (
                <CheckCircle size={40} className='import-result-icon' />
              ) : (
                <AlertCircle size={40} className='import-result-icon' />
              )}
              <h4>
                {created.length > 0
                  ? `${plural(created.length, 'producto creado', 'productos creados')} en borrador`
                  : 'No se creó ningún producto'}
              </h4>
              {created.length > 0 && (
                <p className='font-light'>
                  Para publicarlos, agrega sus imágenes y documentos y envíalos a revisión
                  desde Mis productos.
                </p>
              )}
              {outcomes.length < validRows.length && (
                <p className='font-light'>
                  La importación se detuvo antes de finalizar:{' '}
                  {plural(validRows.length - outcomes.length, 'fila quedó', 'filas quedaron')} sin
                  procesar.
                </p>
              )}
            </div>

            {failed.length > 0 && (
              <div className='alert alert-danger'>
                <strong className='d-block mb-1'>
                  No fue posible crear los siguientes productos:
                </strong>
                <ul className='import-errors'>
                  {failed.map((outcome) => (
                    <li key={outcome.rowNumber}>
                      Fila {outcome.rowNumber}, {outcome.name}: {outcome.messages.join(' ')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        <input
          ref={inputRef}
          type='file'
          accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          className='d-none'
          onChange={handleInput}
        />
      </ModalBody>

      {/* Atras a la izquierda, el avance en el centro y la accion del paso a
          la derecha, como en el registro de un producto. */}
      <ModalFooter className='steps-footer'>
        {stepIndex === 0 && (
          <button type='button' className='btn btn-outline-secondary' onClick={close}>
            Cancelar
          </button>
        )}
        {stepIndex === 1 && (
          <button
            type='button'
            className='btn btn-outline-secondary btn-with-icon'
            disabled={phase === 'reading'}
            onClick={() => setOnUpload(false)}
          >
            <ArrowLeft size={15} /> Anterior
          </button>
        )}
        {phase === 'review' && (
          <button type='button' className='btn btn-outline-secondary' onClick={chooseAnother}>
            Cambiar archivo
          </button>
        )}
        {phase === 'importing' && (
          <button type='button' className='btn btn-outline-secondary' onClick={importer.cancel}>
            Detener importación
          </button>
        )}
        {phase === 'done' && (
          <button type='button' className='btn btn-outline-secondary' onClick={chooseAnother}>
            Importar otro archivo
          </button>
        )}

        <span className='font-light steps-footer-progress'>
          Paso {stepIndex + 1} de {STEPS.length}
        </span>

        {stepIndex === 0 && (
          <button
            type='button'
            className='btn btn-primary btn-with-icon'
            disabled={loadingCategories || categoriesMissing}
            onClick={() => setOnUpload(true)}
          >
            Continuar <ArrowRight size={15} />
          </button>
        )}
        {/* En la carga no hay boton de avanzar: avanza el archivo al leerse.
            El hueco mantiene el avance en el centro. */}
        {stepIndex === 1 && <span className='steps-footer-spacer' />}
        {phase === 'review' && (
          <button
            type='button'
            className='btn btn-primary'
            disabled={validRows.length === 0 || !declaredTemperature}
            onClick={() => void importer.runImport()}
          >
            Importar {plural(validRows.length, 'producto', 'productos')}
          </button>
        )}
        {phase === 'importing' && <span className='steps-footer-spacer' />}
        {phase === 'done' && (
          <button type='button' className='btn btn-primary' onClick={close}>
            Finalizar
          </button>
        )}
      </ModalFooter>
    </Modal>
  );
};

export default ImportProductsModal;
