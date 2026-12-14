'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertTriangle, Check, PlayCircle } from 'react-feather';

import { DATA_RESPONSIBLE } from '@/shared/config/legal';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { PageHeader, PageSkeleton, Panel, VideoDock } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import { useGetSupplierQuery } from '../../api/suppliersApi';
import {
  describeActivityLines,
  describeExporter,
  contactAreaLabel,
} from '../../lib/commercialProfile';
import { companyPath } from '../../lib/companySections';
import { supplierPendings } from '../../lib/pendings';
import RegistrationProgress from '../common/RegistrationProgress';
import { formatTaxId } from '../../lib/taxId';
import StatusBadge from '../common/StatusBadge';

/* Primera pantalla del panel: responde "¿ya puedo operar?".

   Antes repetia, en una lista suelta sobre el fondo gris, cuatro datos que
   estan enteros en Mi empresa. Un resumen que solo resume peor la pantalla de
   al lado no es un resumen.

   Ahora dice tres cosas, y en este orden: si la empresa esta aprobada, que le
   falta para poder cobrar, y los datos con los que Suminia la identifica. Lo
   que falta va antes que lo que ya esta: es lo unico accionable de la pantalla.

   Todo sale del propio modulo. Las cifras que pediria un panel de verdad
   —cuantos productos, cuantos pedidos— viven en products y en orders, y un
   modulo nunca importa otro; el dia que se quieran aqui, entran como
   componentes desde la pagina, que es la que ve a los tres. */

export const SupplierSummaryScreen = () => {
  const user = useAppSelector((state) => state.auth.user);
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const organizationId = user?.organizationId ?? null;
  const [verRecorrido, setVerRecorrido] = useState(false);

  const { data, isLoading, isError, error } = useGetSupplierQuery(
    organizationId as string,
    { skip: !organizationId },
  );

  if (!hydrated || isLoading) {
    return <PageSkeleton variant='dashboard' />;
  }

  if (!organizationId) {
    return (
      <div className='alert alert-secondary'>
        Tu cuenta no está asociada a ninguna empresa.
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(error, 'No se pudo cargar el resumen.')}
      </div>
    );
  }

  const supplier = data.data;
  const isActive = supplier.status === 'ACTIVE';

  /* Cada pendiente lleva al panel donde se resuelve, no solo a la pagina. La
     regla vive en lib/pendings.ts: el formulario de Mi empresa marca los mismos
     paneles con la misma lista. */
  const pendientes = supplierPendings(supplier);

  /* Mientras llena el registro —antes de enviar la solicitud— la pantalla
     recibe a la empresa y la lleva al siguiente paso. Despues ya no hay nada
     que empezar, y la bienvenida sobraria. */
  const registrando = supplier.status === 'PENDING' && !supplier.validationRequestedAt;
  const etiquetaEstado = supplier.status === 'PENDING' ? 'En validación' : undefined;

  return (
    <>
      <PageHeader
        title='Resumen'
        description={
          isActive
            ? 'Consulta el estado de tu empresa y gestiona tu actividad comercial en Suminia.'
            : 'Conoce el estado de tu empresa en Suminia y completa los pasos para comenzar a operar.'
        }
      />

      {registrando && (
        <section className='welcome-banner'>
          <span className='welcome-banner-eyebrow'>Te damos la bienvenida a Suminia</span>
          <h2>Comencemos, {supplier.name}</h2>
          <div className='welcome-banner-actions'>
            <Link
              href={pendientes[0]?.href ?? companyPath('supplier', 'empresa')}
              className='btn welcome-banner-primary'
            >
              Continuar registro
            </Link>
            <button
              type='button'
              className='btn welcome-banner-secondary btn-with-icon'
              onClick={() => setVerRecorrido(true)}
            >
              <PlayCircle size={16} /> Ver recorrido
            </button>
          </div>
        </section>
      )}

      {/* Mientras se llena el registro, el panel es solo el progreso: el
          nombre ya lo dice la bienvenida, y el estado, los pasos pendientes.
          Que Suminia esta revisando solo se dice despues de enviar la
          solicitud; antes se leia incluso con el registro en 0 %. */}
      <Panel
        title={registrando ? undefined : supplier.name}
        description={
          isActive
            ? 'Tu empresa ha sido aprobada. Ya formas parte de nuestra red de proveedores.'
            : supplier.validationRequestedAt
              ? 'El equipo de Suminia está revisando tus datos. Te avisamos en cuanto quede activa.'
              : undefined
        }
        aside={
          registrando ? undefined : (
            <StatusBadge status={supplier.status} label={etiquetaEstado} />
          )
        }
      >
        {/* Mientras la empresa esta en revision, el avance del registro: cuanto
            lleva, que paso le falta y a donde ir a llenarlo. Al quedar
            aprobada ya no hay registro que avanzar, y vuelve la lista de lo que
            falte.

            Lo que falta, antes que lo que ya esta: es lo unico que se puede
            hacer desde esta pantalla. Cuando no falta nada tampoco se calla
            —decirlo es la mitad de la respuesta a "¿ya puedo operar?"—. */}
        {supplier.status === 'PENDING' ? (
          <RegistrationProgress
            kind='supplier'
            pendientes={pendientes}
            submitted={Boolean(supplier.validationRequestedAt)}
          />
        ) : pendientes.length > 0 ? (
          <ul className='summary-todo'>
            {pendientes.map((pendiente) => (
              <li key={pendiente.texto}>
                <AlertTriangle size={17} />
                <span>{pendiente.texto}</span>
                <Link href={pendiente.href}>{pendiente.enlace}</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className='summary-ready'>
            <Check size={17} />
            {isActive
              ? 'La información y la documentación de tu empresa fueron validadas correctamente.'
              : 'No falta nada: tu perfil, tus contactos, tus documentos y tus datos de cobro están completos.'}
          </p>
        )}
      </Panel>

      {supplier.status === 'PENDING' && (
        <Panel
          className='help-panel'
          title='¿Necesitas ayuda con tu registro?'
          description='Nuestro equipo está disponible para acompañarte.'
          aside={
            <a href={`mailto:${DATA_RESPONSIBLE.email}`} className='btn btn-outline-secondary btn-sm'>
              Contactar soporte
            </a>
          }
        />
      )}

      <Panel
        title='Información de la empresa'
        description='Consulta y actualiza los datos de identificación de tu empresa en Suminia.'
        aside={
          <Link href='/supplier/account/company' className='btn btn-outline-secondary btn-sm'>
            Editar
          </Link>
        }
      >
        <ul className='data-list'>
          <li>
            <span className='font-light'>NIT</span>
            <span>{formatTaxId(supplier.taxId)}</span>
          </li>
          <li>
            <span className='font-light'>Razón social</span>
            <span>{supplier.legalName}</span>
          </li>
          <li>
            <span className='font-light'>Ciudad</span>
            <span>{supplier.city ?? '—'}</span>
          </li>
          {/* Que vende en cada actividad: "Fabricante: Mobiliario hospitalario". */}
          <li>
            <span className='font-light'>Actividades y líneas</span>
            <span>{describeActivityLines(supplier).join(' · ') || '—'}</span>
          </li>
          <li>
            <span className='font-light'>Exporta</span>
            <span>{describeExporter(supplier.exporter) ?? '—'}</span>
          </li>
          <li>
            <span className='font-light'>Contactos registrados</span>
            <span>
              {supplier.contacts?.length
                ? supplier.contacts
                    .map(
                      (contact) =>
                        `${contactAreaLabel(contact)}: ${contact.name}`,
                    )
                    .join(' · ')
                : '—'}
            </span>
          </li>
          <li>
            <span className='font-light'>Correos para órdenes</span>
            <span>{supplier.orderEmails?.length ? supplier.orderEmails.join(', ') : '—'}</span>
          </li>
          <li>
            <span className='font-light'>Dirección</span>
            <span>{supplier.address ?? '—'}</span>
          </li>
          <li>
            <span className='font-light'>Bodegas</span>
            <span>
              {supplier.warehouses?.length
                ? supplier.warehouses
                    .map((warehouse) => warehouse.name ?? warehouse.city)
                    .join(' · ')
                : '—'}
            </span>
          </li>
        </ul>
      </Panel>

      {verRecorrido && (
        <VideoDock title='Recorrido por Suminia' onClose={() => setVerRecorrido(false)} />
      )}
    </>
  );
};

export default SupplierSummaryScreen;
