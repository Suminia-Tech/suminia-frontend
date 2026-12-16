'use client';

import Link from 'next/link';
import type { FormEvent, ReactNode } from 'react';
import { ChevronLeft } from 'react-feather';

import { PageHeader, PageSkeleton } from '@/shared/ui';

import { LOGISTICS_PATH, blockMeta } from '../../../lib/logistics';
import type { LogisticsBlock } from '../../../model/logistics.types';

/* Lo comun a las cuatro pantallas: el regreso a Condiciones logisticas, la
   cabecera con el titulo del bloque y, al pie, el estado de los cambios con
   los botones de volver y guardar. Un solo boton de guardar por pantalla:
   guarda el bloque entero. */

interface LogisticsBlockFrameProps {
  block: LogisticsBlock;
  loading: boolean;
  loadError: string | null;
  canEdit: boolean;
  dirty: boolean;
  saving: boolean;
  /** El error que devolvio el backend al guardar. */
  saveError: string | null;
  saveLabel: string;
  onSubmit: () => void;
  children: ReactNode;
}

export const LogisticsBlockFrame = ({
  block,
  loading,
  loadError,
  canEdit,
  dirty,
  saving,
  saveError,
  saveLabel,
  onSubmit,
  children,
}: LogisticsBlockFrameProps) => {
  const meta = blockMeta(block);

  const enviar = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <>
      <Link href={LOGISTICS_PATH} className='back-link'>
        <ChevronLeft size={16} />
        Condiciones logísticas
      </Link>
      <PageHeader title={meta.title} description={meta.description} />

      {loading ? (
        <PageSkeleton variant='form' />
      ) : loadError ? (
        <div className='alert alert-danger'>{loadError}</div>
      ) : (
        <form onSubmit={enviar} noValidate>
          {!canEdit && (
            <div className='alert alert-secondary'>
              Tu usuario puede consultar estas condiciones, pero no modificarlas.
            </div>
          )}
          <fieldset disabled={!canEdit || saving} className='logistics-fieldset'>
            {children}
          </fieldset>

          {saveError && (
            <div className='alert alert-danger' role='alert'>
              {saveError}
            </div>
          )}

          <div className='form-actions is-sticky'>
            <span role='status' className='logistics-dirty'>
              {dirty && <span className='document-state is-neutral'>Cambios sin guardar</span>}
            </span>
            <Link href={LOGISTICS_PATH} className='btn btn-outline-secondary'>
              Volver
            </Link>
            {canEdit && (
              <button type='submit' className='btn btn-primary' disabled={saving}>
                {saving ? 'Guardando...' : saveLabel}
              </button>
            )}
          </div>
        </form>
      )}
    </>
  );
};

export default LogisticsBlockFrame;
