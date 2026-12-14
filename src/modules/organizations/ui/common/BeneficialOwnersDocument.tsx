'use client';

import { useRef, type ChangeEvent } from 'react';
import { toast } from 'react-toastify';

import { useOrganizationDocuments } from '../../hooks/useOrganizationDocuments';
import type { OrganizationKind } from '../../hooks/useOrganizationAdmin';
import { BENEFICIAL_OWNERS_DOCUMENT } from '../../lib/commercialProfile';
import { documentSlot } from '../../lib/documentStatus';
import type { OrganizationDocument } from '../../model/organization.types';
import LegalDocumentSlot from './LegalDocumentSlot';

/* El documento con los beneficiarios finales, cuando la empresa elige
   adjuntarlo en vez de diligenciarlos. El mismo hueco que cualquier documento
   legal —versiones, estado de la revision, arrastrar y soltar—, pero aqui, en
   la declaracion, que es donde se pregunta por ellos. Admite ademas Excel.

   Se sube en el momento, como los demas: la declaracion solo comprueba al
   enviarse que ya este. */
const FORMATS = {
  accept:
    'application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  label: 'PDF, XLS o XLSX',
};

const BeneficialOwnersDocument = ({
  kind,
  organizationId,
  documents,
}: {
  kind: OrganizationKind;
  organizationId: string;
  documents: OrganizationDocument[];
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, open, opening, error, clearError } = useOrganizationDocuments(
    kind,
    organizationId,
  );
  const type = BENEFICIAL_OWNERS_DOCUMENT.value;

  const subir = async (file: File) => {
    clearError();
    if (await upload(type, file, FORMATS)) {
      toast.success(`${BENEFICIAL_OWNERS_DOCUMENT.label} cargado`);
    }
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void subir(file);
  };

  return (
    <>
      <div className='document-slots'>
        <LegalDocumentSlot
          option={BENEFICIAL_OWNERS_DOCUMENT}
          slot={documentSlot(documents, type)}
          editable
          reviewable={false}
          uploading={uploading === type}
          uploadDisabled={uploading !== null}
          opening={opening}
          reviewing={false}
          onUpload={() => {
            clearError();
            inputRef.current?.click();
          }}
          onDropFile={(file) => void subir(file)}
          onOpen={open}
          onReview={async () => false}
        />
      </div>
      {error && (
        <div className='alert alert-danger mt-3' onClick={clearError} role='presentation'>
          {error}
        </div>
      )}
      <input
        ref={inputRef}
        type='file'
        accept={FORMATS.accept}
        className='d-none'
        onChange={handleFile}
      />
    </>
  );
};

export default BeneficialOwnersDocument;
