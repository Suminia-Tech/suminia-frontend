'use client';

import Link from 'next/link';
import { AlertCircle, CheckCircle, ChevronRight } from 'react-feather';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { PageHeader, PageSkeleton, Panel } from '@/shared/ui';

import { useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import { LOGISTICS_BLOCKS, blockPath } from '../../../lib/logistics';
import { BLOCK_ICON } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import LogisticsSimulator from './LogisticsSimulator';

/* La pantalla principal: los cuatro bloques, cada uno con su pantalla, y
   debajo el simulador. */
export const LogisticsHomeScreen = () => {
  const { organizationId, organization, logistics, canEdit, isLoading, isError, error } =
    useSupplierLogistics();
  const { drafts } = useLogisticsDrafts();

  if (isLoading) return <PageSkeleton variant='form' />;

  return (
    <>
      <PageHeader
        title='Condiciones logísticas'
        description='Configura la cobertura, las tarifas y los tiempos de entrega de tu empresa.'
      />

      {isError ? (
        <div className='alert alert-danger'>
          {extractErrorMessage(error, 'No fue posible cargar las condiciones logísticas.')}
        </div>
      ) : (
        <>
          <Panel
            title='Configuración logística'
            description='Cada bloque se configura y se guarda por separado.'
            warning={
              logistics?.configured
                ? undefined
                : 'Completa los cuatro bloques para que tus productos se puedan comprar en Suminia.'
            }
          >
            <ul className='registration-steps logistics-blocks'>
              {LOGISTICS_BLOCKS.map((block) => {
                const Icono = BLOCK_ICON[block.id];
                const completo = Boolean(logistics?.status[block.id]);
                const borrador = Boolean(drafts[block.id]);
                return (
                  <li key={block.id}>
                    <Link href={blockPath(block.id)} className={completo ? 'is-done' : undefined}>
                      <span className='logistics-block-icon' aria-hidden='true'>
                        <Icono size={20} />
                      </span>
                      <span className='registration-step-text'>
                        <strong>{block.title}</strong>
                        <small className='font-light'>{block.description}</small>
                      </span>
                      <span className='registration-step-state'>
                        {borrador ? (
                          'Cambios sin guardar'
                        ) : (
                          <>
                            {completo ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                            {completo ? 'Configurado' : 'Pendiente'}
                          </>
                        )}
                      </span>
                      <ChevronRight size={16} className='registration-step-go' />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>

          {organizationId && (
            <LogisticsSimulator
              organizationId={organizationId}
              logistics={logistics}
              canEdit={canEdit}
              hasWarehouses={Boolean(organization?.warehouses?.length)}
            />
          )}
        </>
      )}
    </>
  );
};

export default LogisticsHomeScreen;
