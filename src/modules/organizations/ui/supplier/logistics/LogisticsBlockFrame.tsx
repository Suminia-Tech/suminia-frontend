'use client';

import Link from 'next/link';
import type { FormEvent, ReactNode } from 'react';
import { Calendar, ChevronLeft, Clock, MapPin, Truck } from 'react-feather';
import type { Icon } from 'react-feather';

import { PageSkeleton, Panel } from '@/shared/ui';

import { LOGISTICS_PATH, blockMeta } from '../../../lib/logistics';
import type { LogisticsBlock } from '../../../model/logistics.types';

/* Lo comun a las cuatro pantallas, como en el prototipo: el regreso a
   Condiciones logisticas, una sola tarjeta con el icono del bloque en la
   cabecera y sus secciones separadas por una linea, Volver y Guardar al pie
   de la tarjeta, y debajo el resumen de como queda el bloque. El simulador
   ("Comprobar configuracion") vive en la pantalla principal, que ve los
   cuatro bloques a la vez. */

const SUMMARY_TITLE: Record<LogisticsBlock, string> = {
  coverage: 'Resumen de cobertura',
  rates: 'Así quedan tus tarifas de envío',
  deliveryTimes: 'Así quedan tus tiempos de entrega',
  schedule: 'Así quedan tus días y horarios de operación',
};

export const BLOCK_ICON: Record<LogisticsBlock, Icon> = {
  coverage: MapPin,
  rates: Truck,
  deliveryTimes: Clock,
  schedule: Calendar,
};

/* Una seccion de la tarjeta: titulo, ayuda y, a la derecha, su accion
   ("+ Crear grupo", "+ Agregar tarifa"). La primera va sin linea encima. */
export const LogisticsSection = ({
  id,
  title,
  description,
  action,
  children,
}: {
  /* Para llegar con un enlace o un desplazamiento. */
  id?: string;
  title?: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
}) => (
  /* div y no section: el tema le pone 80px de padding superior a todo
     <section> (base/_reset.scss). */
  <div id={id} className={id ? 'logistics-section scroll-anchor' : 'logistics-section'}>
    {(title || action) && (
      <div className='logistics-section-head'>
        <div>
          {title && <h3>{title}</h3>}
          {description && <p className='font-light'>{description}</p>}
        </div>
        {action}
      </div>
    )}
    {children}
  </div>
);

interface LogisticsBlockFrameProps {
  block: LogisticsBlock;
  loading: boolean;
  loadError: string | null;
  canEdit: boolean;
  dirty: boolean;
  saving: boolean;
  /** El error de validacion o el que devolvio el backend al guardar. */
  saveError: string | null;
  saveLabel: string;
  onSubmit: () => void;
  /** Como queda el bloque con lo que hay en pantalla. */
  /** Sin resumen en Tarifas y Tiempos: su tabla ya lo muestra. */
  summary?: ReactNode;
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
  summary,
  children,
}: LogisticsBlockFrameProps) => {
  const meta = blockMeta(block);
  const Icono = BLOCK_ICON[block];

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

      {loading ? (
        <PageSkeleton variant='form' />
      ) : loadError ? (
        <div className='alert alert-danger'>{loadError}</div>
      ) : (
        <>
          <form className='logistics-form' onSubmit={enviar} noValidate>
            <Panel
              className='logistics-card'
              icon={<Icono size={20} />}
              title={meta.title}
              description={meta.description}
            >
              {!canEdit && (
                <div className='alert alert-secondary'>
                  Tu usuario puede consultar estas condiciones, pero no modificarlas.
                </div>
              )}
              <fieldset disabled={!canEdit || saving} className='logistics-fieldset'>
                {children}
              </fieldset>

              {saveError && (
                <p className='text-danger mb-0 mt-3' role='alert'>
                  {saveError}
                </p>
              )}

              <div className='logistics-footer'>
                <Link href={LOGISTICS_PATH} className='btn btn-outline-secondary'>
                  Volver
                </Link>
                <div className='logistics-footer-actions'>
                  {dirty && <span className='logistics-status'>Cambios sin guardar</span>}
                  {canEdit && (
                    <button type='submit' className='btn btn-primary' disabled={saving}>
                      {saving ? 'Guardando...' : saveLabel}
                    </button>
                  )}
                </div>
              </div>
            </Panel>
          </form>

          {summary && (
          <Panel
            className='logistics-recap-panel'
            title={SUMMARY_TITLE[block]}
            description={
              dirty
                ? 'Incluye los cambios sin guardar. Guarda para que se apliquen a las órdenes.'
                : 'Esta es la configuración vigente.'
            }
          >
            {summary}
          </Panel>
          )}
        </>
      )}
    </>
  );
};

export default LogisticsBlockFrame;
