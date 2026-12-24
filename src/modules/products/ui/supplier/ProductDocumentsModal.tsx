'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { CheckCircle, Eye, FileText, Trash2, Upload, UploadCloud } from 'react-feather';
import { toast } from 'react-toastify';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDateTime } from '@/shared/lib/dates';
import { ConfirmModal, FileDropZone } from '@/shared/ui';

import { useRemoveDocumentMutation } from '../../api/productsApi';
import { DOCUMENT_ACCEPT, useDocumentUpload } from '../../hooks/useDocumentUpload';
import { useOpenDocument } from '../../hooks/useOpenDocument';
import {
  DOCUMENT_HELP,
  DOCUMENT_LABEL,
  documentHelp,
  documentLabel,
  OFFERED_DOCUMENTS,
  requiredDocuments,
  STUDY_TYPE_OPTIONS,
  studyTypeLabel,
} from '../../lib/productTypes';
import type { Product, ProductDocumentType } from '../../model/product.types';
import { DocumentHistory } from '../common/DocumentHistory';

interface ProductDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
}

/* Los documentos tecnicos y sanitarios que direccion tecnica revisa antes de
   publicar el producto. Un hueco por tipo: subir otro del mismo tipo reemplaza
   al anterior, de modo que nunca hay dos registros sanitarios que comparar. El
   anterior no se borra: queda como version anterior, con su fecha.

   El registro sanitario y la ficha tecnica se ofrecen siempre. El CCAA ya no:
   es de la empresa y se sube en Mi empresa; un CCAA que un producto ya tenia
   sigue apareciendo mientras exista, para poder quitarlo. */
export const ProductDocumentsPanel = ({ product }: { product: Product }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<ProductDocumentType | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const { upload, uploading, error, clearError } = useDocumentUpload(product.id);
  const { open, opening } = useOpenDocument(product.id);
  const [removeDocument, { isLoading: isRemoving }] = useRemoveDocumentMutation();

  const required = requiredDocuments(
    product.type,
    product.sanitaryRegistration,
  );
  /* Los estudios van aparte: no tienen un hueco por tipo, se agregan
     tantos como haya. */
  const slots = [
    ...new Set<ProductDocumentType>([
      ...OFFERED_DOCUMENTS,
      ...required,
      ...product.documents.map((document) => document.type),
    ]),
  ].filter((type) => type !== 'STUDY');
  const studies = product.documents.filter((document) => document.type === 'STUDY');
  const [studyType, setStudyType] = useState('');
  const [studyTitle, setStudyTitle] = useState('');
  const [studyError, setStudyError] = useState<string | null>(null);

  /* A un producto publicado o en revision no se le quita un soporte exigido:
     el backend lo rechaza. Se reemplaza subiendo otro. */
  const locked = product.status === 'ACTIVE' || product.status === 'PENDING_REVIEW';

  const pick = (type: ProductDocumentType) => {
    setTarget(type);
    clearError();
    inputRef.current?.click();
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    /* Se vacia para que elegir el mismo archivo otra vez vuelva a disparar el
       cambio. */
    event.target.value = '';
    if (!file || !target) return;

    if (target === 'STUDY') {
      if (await upload('STUDY', file, { title: studyTitle.trim(), studyType })) {
        toast.success('Estudio agregado');
        setStudyTitle('');
        setStudyType('');
      }
      return;
    }

    await subir(target, file);
  };

  /* El mismo camino para el archivo elegido con el boton y el soltado encima
     del hueco. Los estudios no: piden tipo y nombre antes del archivo. */
  const subir = async (type: Exclude<ProductDocumentType, 'STUDY'>, file: File) => {
    if (await upload(type, file)) {
      toast.success(`${documentLabel(type, product.sanitaryRegime)} cargado`);
    }
  };

  /* El nombre y el tipo antes del archivo: un estudio sin ellos seria un
     archivo suelto en la ficha. */
  const studyReady = () => {
    if (!studyType) {
      setStudyError('Selecciona el tipo de estudio.');
      return false;
    }
    if (!studyTitle.trim()) {
      setStudyError('Indica el nombre del documento.');
      return false;
    }
    setStudyError(null);
    return true;
  };

  const addStudy = () => {
    if (studyReady()) pick('STUDY');
  };

  /* El estudio soltado sobre su recuadro sigue la misma regla: sin tipo ni
     nombre no se sube, y se dice que falta en vez de perder el archivo en
     silencio. */
  const dropStudy = async (file: File) => {
    clearError();
    if (!studyReady()) return;
    if (await upload('STUDY', file, { title: studyTitle.trim(), studyType })) {
      toast.success('Estudio agregado');
      setStudyTitle('');
      setStudyType('');
    }
  };

  const confirmRemove = async () => {
    if (!pendingDelete) return;

    try {
      await removeDocument({ productId: product.id, documentId: pendingDelete }).unwrap();
      toast.success('Documento retirado');
      setPendingDelete(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'No se pudo retirar el documento.'));
    }
  };

  return (
    <>
        <div className='box-head'>
          <h3>Documentos técnicos y sanitarios</h3>
        </div>
        <p className='font-light'>
          {product.name}. Adjunta los documentos técnicos y sanitarios aplicables al
          producto. Nuestro equipo los revisará antes de aprobar su publicación. Los
          documentos deben estar completos, legibles y vigentes cuando corresponda. PDF,
          JPG o PNG.
        </p>
        {/* Arrastrar ya funcionaba, pero nada lo decia: quien no lo sabia
            buscaba el archivo con el boton cada vez. */}
        <p className='document-drop-hint'>
          <UploadCloud size={16} />
          Puedes arrastrar cada archivo desde tu equipo y soltarlo sobre el documento
          correspondiente.
        </p>

        {product.status === 'ACTIVE' && (
          <div className='alert alert-warning'>
            Si modificas un documento técnico o sanitario del producto, su publicación se
            suspenderá temporalmente. Volverá a estar disponible para compras una vez
            Suminia apruebe la actualización.
          </div>
        )}

        {slots.length === 0 ? (
          <p className='font-light mb-0'>Este producto no requiere documentos.</p>
        ) : (
          <div className='document-slots'>
            {slots.map((type) => {
              const document = product.documents.find((item) => item.type === type);
              const isRequired = required.includes(type);

              return (
                <FileDropZone
                  className={`document-slot is-versioned${document ? ' is-filled' : ''}`}
                  key={type}
                  disabled={uploading !== null}
                  onFile={(file) => {
                    clearError();
                    void subir(type, file);
                  }}
                >
                  {(dragging) => (
                    <>
                      <div className='document-slot-row'>
                        <span className='document-slot-icon'>
                          {document ? <CheckCircle size={18} /> : <FileText size={18} />}
                        </span>

                        <div className='document-slot-text'>
                          {/* Sin "Obligatorio" ni "Opcional": no todo producto tiene
                              registro sanitario, y la etiqueta confundia mas de lo
                              que aclaraba. Lo que falte para enviar a revision lo
                              dice el envio. */}
                          <div className='document-slot-title'>
                            <strong>{documentLabel(type, product.sanitaryRegime)}</strong>
                            {document?.shared && (
                              <span className='document-state is-info'>
                                Catálogo maestro de Suminia
                              </span>
                            )}
                          </div>
                          <small className='font-light'>
                            {dragging
                              ? document
                                ? 'Suelta el archivo para reemplazar el documento.'
                                : 'Suelta el archivo para cargarlo.'
                              : document
                                ? `${document.filename ?? 'Documento cargado'} · subido el ${formatDateTime(document.createdAt)}`
                                : documentHelp(type, product.sanitaryRegime)}
                          </small>
                        </div>

                        <div className='row-actions'>
                          {document && (
                            <button
                              type='button'
                              title='Ver documento'
                              aria-label='Ver documento'
                              disabled={opening === document.id}
                              onClick={() => open(document.id)}
                            >
                              <Eye size={15} />
                            </button>
                          )}
                          <button
                            type='button'
                            title={document ? 'Reemplazar' : 'Subir'}
                            aria-label={document ? 'Reemplazar' : 'Subir'}
                            disabled={uploading !== null}
                            onClick={() => pick(type)}
                          >
                            <Upload size={15} />
                            <span>
                              {uploading === type ? 'Subiendo...' : document ? 'Reemplazar' : 'Subir'}
                            </span>
                          </button>
                          {document && !(locked && isRequired) && (
                            <button
                              type='button'
                              className='is-danger'
                              title='Retirar documento'
                              aria-label='Retirar documento'
                              onClick={() => setPendingDelete(document.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                      <DocumentHistory
                        product={product}
                        type={type}
                        opening={opening}
                        onOpen={open}
                      />
                    </>
                  )}
                </FileDropZone>
              );
            })}
          </div>
        )}

        {/* Los estudios que respaldan el producto: varios, cada uno con su
            tipo y su nombre. Pasan por la revision de Suminia como los demas
            documentos, y aprobados los ve el comprador en la ficha. */}
        <div className='product-studies'>
          <h5 className='product-studies-title'>Estudios del producto</h5>
          <p className='font-light'>
            Estudios que respaldan las características técnicas, la seguridad o el desempeño
            del producto. Suminia los revisa antes de publicarlos.
          </p>

          {studies.length > 0 && (
            <div className='document-slots mb-3'>
              {studies.map((study) => (
                <div className='document-slot is-versioned is-filled' key={study.id}>
                  <div className='document-slot-row'>
                    <span className='document-slot-icon'>
                      <CheckCircle size={18} />
                    </span>
                    <div className='document-slot-text'>
                      <div className='document-slot-title'>
                        <strong>{study.title ?? 'Estudio'}</strong>
                      </div>
                      <small className='font-light'>
                        {studyTypeLabel(study.studyType)} · {study.filename ?? 'Documento cargado'}
                        {' · '}subido el {formatDateTime(study.createdAt)}
                      </small>
                    </div>
                    <div className='row-actions'>
                      <button
                        type='button'
                        title='Ver documento'
                        aria-label='Ver documento'
                        disabled={opening === study.id}
                        onClick={() => open(study.id)}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type='button'
                        className='is-danger'
                        title='Retirar estudio'
                        aria-label='Retirar estudio'
                        onClick={() => setPendingDelete(study.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tipo, nombre y boton en una fila: es un solo paso, agregar un
              estudio, y apilado ocupaba media pantalla. El recuadro acepta
              tambien el archivo soltado encima. */}
          <FileDropZone
            className='study-dropzone'
            disabled={uploading !== null}
            onFile={(file) => void dropStudy(file)}
          >
            {(dragging) => (
              <>
                <div className='product-studies-form'>
                  <div>
                    <label className='form-label' htmlFor='estudio-tipo'>
                      Tipo de estudio
                    </label>
                    <select
                      id='estudio-tipo'
                      className='form-control'
                      value={studyType}
                      onChange={(event) => setStudyType(event.target.value)}
                    >
                      <option value=''>Selecciona el tipo de estudio</option>
                      {STUDY_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className='form-label' htmlFor='estudio-nombre'>
                      Nombre del documento
                    </label>
                    <input
                      id='estudio-nombre'
                      type='text'
                      className='form-control'
                      maxLength={160}
                      placeholder='Ej. Estudio de estabilidad acelerada'
                      value={studyTitle}
                      onChange={(event) => setStudyTitle(event.target.value)}
                    />
                  </div>
                  <button
                    type='button'
                    className='btn btn-outline-secondary btn-with-icon'
                    disabled={uploading !== null}
                    onClick={addStudy}
                  >
                    <Upload size={15} />
                    {uploading === 'STUDY' ? 'Subiendo...' : 'Agregar estudio'}
                  </button>
                </div>
                <small className='study-dropzone-hint'>
                  {dragging
                    ? 'Suelta el archivo para agregar el estudio.'
                    : 'Indica el tipo y el nombre, y luego selecciona el archivo o arrástralo hasta este recuadro.'}
                </small>
              </>
            )}
          </FileDropZone>
          {studyError && <small className='text-danger d-block mt-2'>{studyError}</small>}
        </div>

        {error && (
          <div className='alert alert-danger mt-3' onClick={clearError} role='presentation'>
            {error}
          </div>
        )}

        <input
          ref={inputRef}
          type='file'
          accept={DOCUMENT_ACCEPT}
          className='d-none'
          onChange={handleFile}
        />
      {pendingDelete && (
        <ConfirmModal
          isOpen={Boolean(pendingDelete)}
          onClose={() => setPendingDelete(null)}
          onConfirm={confirmRemove}
          isLoading={isRemoving}
          title='¿Retirar este documento?'
          confirmLabel='Sí, retirar'
        >
          <p className='mb-0'>
            Deja de estar vigente, pero Suminia lo conserva como versión anterior, con
            su fecha.
          </p>
        </ConfirmModal>
      )}

    </>
  );
};

/* El panel va aparte del modal para poder mostrarse tambien al final del
   registro del producto, sin tener que cerrar uno y abrir otro. */
const ProductDocumentsModal = ({ isOpen, onClose, product }: ProductDocumentsModalProps) => (
  <Modal
    className='add-address-modal product-documents-modal'
    size='lg'
    centered
    scrollable
    isOpen={isOpen}
    toggle={onClose}
  >
    <ModalHeader toggle={onClose}></ModalHeader>
    <ModalBody>
      <ProductDocumentsPanel product={product} />
    </ModalBody>
    <ModalFooter className='pt-0 text-end d-block'>
      <button type='button' className='btn btn-outline-secondary' onClick={onClose}>
        Cerrar
      </button>
    </ModalFooter>
  </Modal>
);

export default ProductDocumentsModal;
