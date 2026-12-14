'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import { useLocationHash } from '@/shared/hooks/useLocationHash';
import { useScrollToHash } from '@/shared/hooks/useScrollToHash';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDate } from '@/shared/lib/dates';
import { PageHeader, PageSkeleton, Panel } from '@/shared/ui';
import { hasPermission } from '@/shared/lib/permissions';
import { useAppSelector } from '@/store/hooks';

import {
  useOrganizationDetail,
  useOrganizationUpdate,
  useRequestValidation,
  type OrganizationKind,
} from '../../hooks/useOrganizationAdmin';
import {
  describeActivityLines,
  describeExporter,
} from '../../lib/commercialProfile';
import {
  COMPANY_SECTIONS,
  companyPath,
  sectionOfAnchor,
  type CompanySection,
} from '../../lib/companySections';
import { avisoDe, buyerPendings, SECTION, supplierPendings } from '../../lib/pendings';
import type { OrganizationStatus } from '../../model/organization.types';
import LegalDocumentsPanel from './LegalDocumentsPanel';
import OrganizationForm, { type OrganizationFormValues } from './OrganizationForm';
import { paymentTermsLocked } from '../../lib/paymentTerms';
import { toZoneRows } from '../../lib/zones';
import CoverageSummary from './CoverageSummary';
import PaymentTermsSummary from './PaymentTermsSummary';
import RegistrationComplete from './RegistrationComplete';
import { toContactRows } from './SupplierContactsFields';
import { toWarehouseRows } from './SupplierWarehousesFields';
import RegistrationProgress from './RegistrationProgress';
import { DeclarationStatusPanel } from './DeclarationStatusPanel';


const pesos = (valor: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);

/* Los datos de la propia empresa y en que va su solicitud.

   El id sale de la sesion y no de la URL: cada quien solo puede ver la suya, y
   el backend lo verifica ademas por su cuenta.

   Es la misma pantalla para los dos lados del marketplace —se registran igual y
   se aprueban igual— y lo unico que cambia es a que endpoint va.

   El bloque de estado existe porque la franja de arriba dice "estamos
   verificando tu empresa" y ahi se acababa la historia: no habia donde ver que
   se mando, ni cuando, ni que falta. Una solicitud que no se puede consultar se
   parece demasiado a una que se perdio. */

const EXPLICACION: Record<OrganizationStatus, string | null> = {
  /* En revision no se avisa nada: la franja de avance ya dice que falta. */
  PENDING: null,
  ACTIVE: null,
  SUSPENDED:
    'Tu empresa está suspendida: puedes entrar y ver los productos, pero no sus precios ni comprar. Escríbenos para saber que hace falta para reactivarla.',
  REJECTED:
    'Tu solicitud no fue aprobada. Si crees que se trata de un error, escríbenos y la revisamos de nuevo.',
};

const CLASE_AVISO: Record<OrganizationStatus, string> = {
  PENDING: 'alert alert-warning',
  ACTIVE: 'alert alert-success',
  SUSPENDED: 'alert alert-danger',
  REJECTED: 'alert alert-danger',
};

interface MyCompanyScreenProps {
  kind: OrganizationKind;
  /* La subseccion que se esta viendo; cada una es su propia ruta. */
  section: CompanySection;
}

export const MyCompanyScreen = ({ kind, section }: MyCompanyScreenProps) => {
  const user = useAppSelector((state) => state.auth.user);
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const organizationId = user?.organizationId ?? null;

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useOrganizationDetail(
    kind,
    organizationId as string,
    { skip: !organizationId },
  );
  const { update, isSaving } = useOrganizationUpdate(kind);
  const { request: requestValidation, isSending } = useRequestValidation(kind);

  const canEdit = hasPermission(user, 'organization:update');
  const organization = data?.data;

  /* Los enlaces del Resumen traen el panel en el ancla —#cuenta-pagos— y aqui
     se llega a el en cuanto los datos estan pintados. */
  useScrollToHash(Boolean(organization));

  /* Los enlaces viejos llevaban todo a /company#<panel>, y la campana de un
     aviso anterior todavia puede traer uno: se pasa a la pagina donde vive ese
     panel, con la misma ancla. */
  const hash = useLocationHash();
  const router = useRouter();
  const destinoDelAncla = section === 'empresa' ? sectionOfAnchor(hash) : null;
  useEffect(() => {
    if (destinoDelAncla && destinoDelAncla !== 'empresa') {
      router.replace(`${companyPath(kind, destinoDelAncla)}#${hash}`);
    }
  }, [destinoDelAncla, hash, kind, router]);

  const meta = COMPANY_SECTIONS[kind].find((item) => item.id === section) ?? COMPANY_SECTIONS[kind][0];
  /* Un error al guardar puede ser de otra subseccion: se lleva alli. */
  const goToSection = (next: CompanySection) => router.push(companyPath(kind, next));

  /* Al enviar la solicitud se confirma aqui mismo que el registro quedo
     completo. Despues la confirmacion vive en el Resumen: repetirla arriba de
     cada subseccion empujaria hacia abajo lo que se viene a consultar. */
  const [recienEnviada, setRecienEnviada] = useState(false);

  const enviarSolicitud = async () => {
    if (!organizationId) return;
    try {
      await requestValidation(organizationId).unwrap();
      setRecienEnviada(true);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'No fue posible enviar la solicitud.'));
    }
  };

  const handleSubmit = async (values: OrganizationFormValues) => {
    if (!organizationId || !organization) return;
    setErrorMessage(null);

    try {
      await update({
        id: organizationId,
        data: {
          name: values.name.trim(),
          /* Solo del proveedor, y vacio significa quitarlo: por eso null
             explicito y no omitir el campo.

             Los cinco de la cuenta van siempre juntos, tal y como los exige el
             backend: o los cinco con valor, o los cinco nulos. */
          ...(kind === 'supplier'
            ? {
                minOrderValue:
                  values.minOrder === 'no' || values.minOrderValue.trim() === ''
                    ? null
                    : Number(values.minOrderValue),
                /* La cobertura con sus zonas. Sin elegir aun, no se manda,
                   para no borrar lo que hubiera configurado antes. */
                ...(values.coverage && {
                  zones: toZoneRows(values.zones),
                  coverageExclusions: values.coverageExclusions,
                }),
                bankName: values.bankName.trim() || null,
                bankAccountType:
                  (values.bankAccountType.trim() as
                    | 'AHORROS'
                    | 'CORRIENTE'
                    | '') || null,
                bankAccountNumber: values.bankAccountNumber.trim() || null,
                breBKey: values.breBKey.trim() || null,
                /* Titular y NIT son los de la empresa: el backend los fija desde
                   los datos legales, y aqui se mandan igual para que la cuenta
                   viaje entera. Sin banco no hay cuenta, ni titular. */
                bankAccountHolder: values.bankName.trim() ? organization.legalName : null,
                bankAccountHolderTaxId: values.bankName.trim() ? organization.taxId : null,
                /* Las condiciones de pago no viajan si estan bloqueadas: se
                   leen y su modificacion se solicita a Suminia. */
                ...(!paymentTermsLocked(organization) && {
                  paymentTermDays:
                    values.paymentCondition === 'cash'
                      ? 0
                      : values.paymentCondition === 'credit'
                        ? Number(values.paymentTermDays)
                        : null,
                  supplierCreditLimit:
                    values.paymentCondition === 'credit' && values.supplierCreditLimit.trim()
                      ? Number(values.supplierCreditLimit)
                      : null,
                  ...(values.earlyPayment && {
                    offersEarlyPaymentDiscount: values.earlyPayment === 'yes',
                    earlyPaymentDiscounts:
                      values.earlyPayment === 'yes'
                        ? values.earlyPaymentDiscounts.map((d) => ({
                            rate: Number(d.rate),
                            days: Number(d.days),
                          }))
                        : [],
                  }),
                }),
                /* La relacion actividad → lineas; el backend saca de ella las
                   dos listas de siempre. */
                activityLines: values.activityLines,
                exporter:
                  values.exporter === '' ? null : values.exporter === 'yes',
                issuesElectronicInvoices:
                  values.electronicInvoicing === ''
                    ? null
                    : values.electronicInvoicing === 'yes',
                /* El backend reemplaza la lista entera, y lo que no llega se
                   borra: van todas las areas de todas las personas. */
                contacts: toContactRows(values.contacts),
                customContactAreas: values.customAreas,
                warehouses: toWarehouseRows(values.warehouses),
                orderEmails: values.orderEmails
                  .map((email) => email.trim())
                  .filter(Boolean),
              }
            : /* El proveedor ya no edita correo ni telefono generales: los
                 reemplazan los contactos por area. El comprador si. */
              {
                email: values.email.trim(),
                phone: values.phone.trim() || null,
                /* El perfil viaja entero; si no se eligio nada, no viaja y
                   queda como estaba. */
                ...(values.legalNature && values.buyerActivity
                  ? {
                      legalNature: values.legalNature,
                      buyerActivity: values.buyerActivity,
                      ipsSector: values.ipsSector || null,
                      activityOther: values.activityOther.trim() || null,
                    }
                  : {}),
                bankName: values.bankName.trim() || null,
                bankAccountNumber: values.bankAccountNumber.trim() || null,
                /* Una fila por area, como en el proveedor. Sin cargo: el
                   area lo dice. */
                contacts: toContactRows(values.contacts).map((contact) => ({
                  ...contact,
                  position: null,
                })),
                customContactAreas: values.customAreas,
              }),
          // Cadena vacia significa "sin dato": el backend acepta null para
          // limpiar el campo, pero rechaza "" en los que valida formato.
          address: values.address.trim() || null,
          city: values.city || null,
          department: values.city ? values.department : null,
        },
      }).unwrap();
      toast.success('Datos actualizados');
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'No se pudieron guardar los cambios.'));
    }
  };

  if (!hydrated || isLoading) {
    return <PageSkeleton variant='form' />;
  }

  /* El personal interno de Suminia no pertenece a ninguna organizacion, de modo
     que esta pantalla no aplica para ellos. */
  if (!organizationId) {
    return (
      <div className='alert alert-secondary'>
        Tu cuenta no está asociada a ninguna empresa.
      </div>
    );
  }

  if (isError || !organization) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(error, 'No se pudieron cargar los datos de la empresa.')}
      </div>
    );
  }

  const explicacion = EXPLICACION[organization.status];
  /* Lo que falta llenar, con el panel donde se llena. El formulario marca esos
     paneles; al comprador ademas se le lista arriba, porque no tiene Resumen. */
  const pendientes =
    kind === 'buyer' ? buyerPendings(organization) : supplierPendings(organization);
  const solicitada = formatDate(organization.validationRequestedAt);

  const readOnlyFields = [
    { label: 'Razón social', value: organization.legalName },
    {
      label: kind === 'supplier' ? 'Ciudad de la oficina principal' : 'Ciudad',
      value: organization.city,
    },
    ...(kind === 'supplier'
      ? [
          {
            label: 'Factura electrónica',
            value:
              organization.issuesElectronicInvoices == null
                ? null
                : organization.issuesElectronicInvoices
                  ? 'Sí'
                  : 'No',
          },
          {
            label: 'Actividades y líneas',
            value: describeActivityLines(organization).join(' · ') || null,
          },
          { label: 'Exporta', value: describeExporter(organization.exporter) },
        ]
      : [
          { label: 'Correo de contacto', value: organization.email },
          { label: 'Teléfono', value: organization.phone },
        ]),
    {
      label: kind === 'supplier' ? 'Dirección de la oficina principal' : 'Dirección',
      value: organization.address,
    },
  ];

  return (
    <>
      {/* El titulo es el de la seccion, no el nombre de la empresa. Antes el
          `h1` decia "Distribuidora Medica del Norte" y no habia forma de saber,
          mirando la pantalla, que era "Mi empresa" y no "Mi perfil". El nombre
          pasa a encabezar el panel de estado, que es de lo que habla. */}
      <PageHeader title={meta.title} description={meta.description} />

      {/* Lo mismo arriba de cada subseccion, y no solo en Datos generales: el
          avance del registro en una franja, con los pasos en una linea. Antes
          la primera subseccion cargaba ademas el aviso de revision y la lista
          de todos los pasos con lo que falta en cada uno; eso empujaba hacia
          abajo lo que se vino a llenar, y ya lo dice el panel de cada
          subseccion. La suspension o el rechazo si se avisan: cambian lo que
          la empresa puede hacer. */}
      {explicacion && <div className={CLASE_AVISO[organization.status]}>{explicacion}</div>}

      {(organization.status === 'PENDING' || pendientes.length > 0) && (
        <Panel>
          <RegistrationProgress
            kind={kind}
            pendientes={pendientes}
            compact
            current={section}
          />
          {/* Lo que tiene que hacer, no cuando se registro: con todo pendiente,
              una fecha de "solicitud enviada" hacia creer que ya estaba en
              revision. La solicitud se envia una vez, con el registro
              completo, y es el unico aviso que recibe el personal. */}
          <div className='registration-progress-foot'>
            <p className='registration-progress-note font-light'>
              {pendientes.length > 0
                ? 'Completa las secciones marcadas.'
                : solicitada
                  ? `Solicitud de validación enviada el ${solicitada}. Suminia está validando la información de ${kind === 'buyer' ? 'tu organización' : 'tu empresa'}.`
                  : 'Tu registro está completo. Envíalo para que Suminia lo valide.'}
            </p>
            {organization.status === 'PENDING' && !solicitada && canEdit && (
              <button
                type='button'
                className='btn btn-primary btn-sm'
                disabled={pendientes.length > 0 || isSending}
                onClick={() => void enviarSolicitud()}
              >
                {isSending ? 'Enviando...' : 'Enviar solicitud de validación'}
              </button>
            )}
          </div>
          {recienEnviada && <RegistrationComplete kind={kind} />}
        </Panel>
      )}

      {errorMessage && <div className='alert alert-danger'>{errorMessage}</div>}

      {canEdit ? (
        <OrganizationForm
          tab={section}
          onTabChange={goToSection}
          key={organization.updatedAt}
          organization={organization}
          isSaving={isSaving}
          onSubmit={handleSubmit}
          showSupplierFields={kind === 'supplier'}
          pendientes={pendientes}
          legalDocuments={
            <>
              <LegalDocumentsPanel
                id={SECTION.documents}
                warning={avisoDe(pendientes, 'documents')}
                kind={kind}
                organizationId={organization.id}
                documents={organization.documents ?? []}
                editable
                legalNature={organization.legalNature}
              />
              {/* Las del proveedor, en su propio panel: no se exigen, y
                  mezcladas con las legales parecerian faltantes. */}
              {kind === 'supplier' && (
                <LegalDocumentsPanel
                  group='sanitary'
                  kind={kind}
                  organizationId={organization.id}
                  documents={organization.documents ?? []}
                  editable
                />
              )}
              {/* Lo legal junto: la declaracion se firma en su pantalla, pero
                  se busca aqui. */}
              <DeclarationStatusPanel kind={kind} organization={organization} />
            </>
          }
        />
      ) : (
        /* Sin organization:update los datos se leen, no se editan. Se ve lo
           mismo que llena el administrador —tambien los documentos y las
           bodegas—, solo que sin botones: quien opera necesita saber en que va
           la empresa aunque no le toque cambiarlo. Contactos y perfil no
           tienen vista de lectura: el menu no los ofrece, y a quien llega por
           un enlace se le dice por que no hay nada. */
        <>
          {(section === 'contacto' || section === 'perfil') && (
            <div className='alert alert-secondary'>
              Solo el administrador de tu empresa puede ver y modificar esta sección.
            </div>
          )}
          {section === 'empresa' && (
          <Panel
            title='Información de la empresa'
            description='Solo el administrador de tu empresa puede modificarlos.'
          >
            <ul className='data-list'>
              {readOnlyFields.map(({ label, value }) => (
                <li key={label}>
                  <span className='font-light'>{label}</span>
                  <span>{value ?? '—'}</span>
                </li>
              ))}
            </ul>
          </Panel>
          )}

          {kind === 'supplier' && section === 'empresa' && (
            <Panel
              title='Bodegas y puntos de inventario'
              description='Dónde guarda y desde dónde despacha la mercancía tu empresa.'
            >
              {organization.warehouses?.length ? (
                <ul className='data-list'>
                  {organization.warehouses.map((warehouse, index) => (
                    <li key={warehouse.id}>
                      <span className='font-light'>
                        {warehouse.name ?? `Bodega ${index + 1}`}
                      </span>
                      <span>
                        {warehouse.address} · {warehouse.city}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='font-light mb-0'>Tu empresa aún no ha registrado bodegas.</p>
              )}
            </Panel>
          )}

          {kind === 'supplier' && section === 'condiciones' && (
            <Panel
              title='Condiciones de pago'
              description='La modalidad de pago y los descuentos que ofrece tu empresa.'
            >
              <ul className='data-list'>
                <PaymentTermsSummary organization={organization} />
              </ul>
            </Panel>
          )}

          {kind === 'supplier' && section === 'logistica' && (
            <Panel
              title='Cobertura de distribución'
              description='Los destinos que atiende tu empresa, con el tiempo de entrega y el costo de envío de cada uno.'
            >
              <ul className='data-list'>
                <CoverageSummary organization={organization} />
              </ul>
            </Panel>
          )}

          {section === 'documentos' && (
            <>
              <LegalDocumentsPanel
                kind={kind}
                organizationId={organization.id}
                documents={organization.documents ?? []}
                editable={false}
                legalNature={organization.legalNature}
              />
              {kind === 'supplier' && (
                <LegalDocumentsPanel
                  group='sanitary'
                  kind={kind}
                  organizationId={organization.id}
                  documents={organization.documents ?? []}
                  editable={false}
                />
              )}
            </>
          )}
        </>
      )}
    </>
  );
};

export default MyCompanyScreen;
