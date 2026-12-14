'use client';

import { useRef, type ChangeEvent } from 'react';
import { toast } from 'react-toastify';

import { DOCUMENT_ACCEPT } from '../../hooks/useDocumentFlow';
import {
  useOrganizationDocuments,
  useReviewOrganizationDocument,
} from '../../hooks/useOrganizationDocuments';
import { CREDIT_LIMIT_LETTER_OPTION } from '../../lib/commercialProfile';
import { documentSlot } from '../../lib/documentStatus';
import type { OrganizationDocument } from '../../model/organization.types';
import LegalDocumentSlot from './LegalDocumentSlot';

interface CreditLetterSlotProps {
  organizationId: string;
  documents: OrganizationDocument[];
  /* El proveedor la sube; el personal de Suminia la abre y la revisa. */
  editable: boolean;
  reviewable?: boolean;
}

/* La carta de cupo de credito, junto al cupo que respalda: es el mismo
   documento que los demas —versiones, revision, vencimiento—, y se pinta
   igual. Se sube al momento, no con "Guardar cambios". */
const CreditLetterSlot = ({
  organizationId,
  documents,
  editable,
  reviewable = false,
}: CreditLetterSlotProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, open, opening, error, clearError } = useOrganizationDocuments(
    'supplier',
    organizationId,
  );
  const revision = useReviewOrganizationDocument('supplier', organizationId);
  const tipo = CREDIT_LIMIT_LETTER_OPTION.value;

  const subir = async (file: File) => {
    if (await upload(tipo, file)) toast.success('Carta de cupo de crédito cargada');
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await subir(file);
  };

  return (
    <>
      <LegalDocumentSlot
        option={CREDIT_LIMIT_LETTER_OPTION}
        slot={documentSlot(documents, tipo, null)}
        editable={editable}
        reviewable={reviewable}
        uploading={uploading === tipo}
        uploadDisabled={uploading !== null}
        opening={opening}
        reviewing={revision.reviewing !== null}
        onUpload={() => {
          clearError();
          inputRef.current?.click();
        }}
        onDropFile={(file) => {
          clearError();
          void subir(file);
        }}
        onOpen={open}
        onReview={async (documentId, data) => {
          const ok = await revision.review(documentId, data);
          if (ok) {
            toast.success(
              data.decision === 'APPROVE'
                ? 'Carta de cupo de crédito aprobada'
                : 'Carta de cupo de crédito rechazada',
            );
          }
          return ok;
        }}
      />
      {(error || revision.error) && (
        <small className='text-danger d-block mt-1'>{error ?? revision.error}</small>
      )}
      {editable && (
        <input
          ref={inputRef}
          type='file'
          accept={DOCUMENT_ACCEPT}
          className='d-none'
          onChange={handleFile}
        />
      )}
    </>
  );
};

export default CreditLetterSlot;
