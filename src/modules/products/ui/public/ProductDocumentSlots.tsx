'use client';

import { CheckCircle, Eye, FileText } from 'react-feather';

import { useOpenPublicDocument } from '../../hooks/useOpenPublicDocument';
import { DOCUMENT_LABEL, documentLabel, studyTypeLabel } from '../../lib/productTypes';
import type {
  ProductDocument,
  ProductDocumentType,
  SanitaryRegime,
} from '../../model/product.types';

/* Los que se muestran siempre, cargados o no. La ficha de datos de seguridad
   solo si esta, porque no aplica a todo producto, y los estudios en su
   propia lista. Todos estan en PUBLIC_DOCUMENT_TYPES del backend. */
const PUBLIC_DOCUMENTS: ProductDocumentType[] = ['SANITARY_REGISTRATION', 'TECHNICAL_SHEET'];

interface ProductDocumentSlotsProps {
  productId: string;
  documents: ProductDocument[];
  sanitaryRegime?: SanitaryRegime | null;
}

/* El registro sanitario, la ficha tecnica y los estudios, para abrirlos desde
   la pestaña Documentación de la ficha. Es lo primero que pide un comprador
   del sector antes de comprar.

   Se pintan con `document-slot`, el mismo hueco de los documentos legales de
   Mi empresa: un documento se ve igual en toda la aplicacion. */
export const ProductDocumentSlots = ({
  productId,
  documents,
  sanitaryRegime,
}: ProductDocumentSlotsProps) => {
  const { open, opening } = useOpenPublicDocument(productId);

  /* Los dos que se publican, cargados o no. Un producto sin ellos no se le
     muestra al comprador; el hueco vacio queda para el proveedor y el personal
     de Suminia, que si ven la ficha. */
  const fds = documents.find((item) => item.type === 'SAFETY_DATA_SHEET') ?? null;
  const huecos = [
    ...PUBLIC_DOCUMENTS.map((type) => ({
      key: type,
      title: documentLabel(type, sanitaryRegime),
      detail: null as string | null,
      document: documents.find((item) => item.type === type) ?? null,
    })),
    ...(fds
      ? [{ key: fds.id, title: DOCUMENT_LABEL.SAFETY_DATA_SHEET, detail: null, document: fds }]
      : []),
    ...documents
      .filter((item) => item.type === 'STUDY')
      .map((study) => ({
        key: study.id,
        title: study.title ?? 'Estudio',
        detail: studyTypeLabel(study.studyType),
        document: study,
      })),
  ];

  return (
    <div className='document-slots'>
      {huecos.map(({ key, title, detail, document }) => (
        <div className={`document-slot${document ? ' is-filled' : ''}`} key={key}>
          <span className='document-slot-icon'>
            {document ? <CheckCircle size={20} /> : <FileText size={20} />}
          </span>
          <div className='document-slot-text'>
            <strong>{title}</strong>
            <small className='font-light'>
              {[detail, document ? (document.filename ?? 'Documento cargado') : 'Sin cargar.']
                .filter(Boolean)
                .join(' · ')}
            </small>
          </div>
          {document && (
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm btn-with-icon'
              disabled={opening === document.id}
              onClick={() => open(document.id)}
            >
              <Eye size={14} /> Ver
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default ProductDocumentSlots;
