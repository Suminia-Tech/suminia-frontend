'use client';

import Link from 'next/link';
import {
  AlertCircle,
  Briefcase,
  CheckCircle,
  ChevronRight,
  Clipboard,
  CreditCard,
  FileText,
  Truck,
  Users,
} from 'react-feather';
import type { Icon } from 'react-feather';

import RegistrationComplete from './RegistrationComplete';

import type { OrganizationKind } from '../../hooks/useOrganizationAdmin';
import {
  COMPANY_SECTIONS,
  companyPath,
  DECLARATION_STEP,
  type CompanySection,
} from '../../lib/companySections';
import type { Pending, PendingKey } from '../../lib/pendings';

/* El avance del registro: cada subseccion de Mi empresa como un paso, completo
   o pendiente, y el porcentaje de los completos.

   Sale de los mismos pendientes que marcan los paneles y el Resumen, de modo
   que la barra no puede decir "completo" de algo que el formulario señala como
   faltante. Un usuario nuevo ve de una vez cuanto le falta y donde: cada paso
   lleva a su pagina y, si esta pendiente, dice que falta. */

type StepId = CompanySection | 'declaracion';

/* En que paso cae cada pendiente. */
const PASO_DE: Record<PendingKey, StepId> = {
  declaration: 'declaracion',
  documents: 'documentos',
  electronicInvoicing: 'empresa',
  profile: 'empresa',
  city: 'empresa',
  contacts: 'contacto',
  orderEmails: 'contacto',
  bank: 'condiciones',
  paymentTerms: 'condiciones',
  coverage: 'logistica',
  buyerNature: 'perfil',
  buyerPayment: 'perfil',
};

const ICONO: Record<StepId, Icon> = {
  empresa: Briefcase,
  documentos: FileText,
  declaracion: Clipboard,
  contacto: Users,
  condiciones: CreditCard,
  logistica: Truck,
  perfil: CreditCard,
};

/* El paso "Mi empresa" se llama por lo que contiene, no por la pagina. */
const TITULO: Partial<Record<CompanySection, string>> = { empresa: 'Datos generales' };

/* `compact`: la version que encabeza cada subseccion de Mi empresa. Los pasos
   van en una sola linea, sin el texto de lo que falta —eso lo marca el panel
   de cada subseccion—, y el de la subseccion abierta se resalta. Asi el avance
   se ve igual en todas, y no solo en Datos generales. */
export const RegistrationProgress = ({
  kind,
  pendientes,
  compact = false,
  current,
  submitted = false,
}: {
  kind: OrganizationKind;
  pendientes: Pending[];
  compact?: boolean;
  current?: CompanySection;
  /* La solicitud de validacion ya se envio: con el registro al 100 %, en
     lugar de los pasos va la confirmacion. */
  submitted?: boolean;
}) => {
  /* Las subsecciones de Mi empresa, con la declaracion despues de los
     documentos: es donde la pide el orden del tramite. */
  const pasos = COMPANY_SECTIONS[kind]
    .flatMap((seccion) => {
      const paso = {
        id: seccion.id as StepId,
        title: TITULO[seccion.id] ?? seccion.title,
        progressText: seccion.progressText,
        href: companyPath(kind, seccion.id),
      };
      if (seccion.id !== 'documentos') return [paso];
      return [
        paso,
        {
          id: 'declaracion' as const,
          title: DECLARATION_STEP.title,
          progressText: DECLARATION_STEP.progressText,
          href: DECLARATION_STEP.href(kind),
        },
      ];
    })
    .map((paso) => {
      const faltan = pendientes.filter((p) => PASO_DE[p.key] === paso.id);
      return { ...paso, faltan, completo: faltan.length === 0 };
    });
  const completos = pasos.filter((p) => p.completo).length;
  const porcentaje = Math.round((completos / pasos.length) * 100);

  return (
    <div className='registration-progress'>
      <div className='registration-progress-head'>
        <strong>Progreso del registro</strong>
        <span>{porcentaje}%</span>
      </div>
      <div
        className='registration-progress-bar'
        role='progressbar'
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label='Progreso del registro'
      >
        <span style={{ width: `${porcentaje}%` }} />
      </div>

      {submitted && porcentaje === 100 && !compact ? (
        <RegistrationComplete kind={kind} />
      ) : compact ? (
        <ul className='registration-steps is-compact'>
          {pasos.map((paso) => {
            const actual = paso.id === current;
            const clases = [paso.completo ? 'is-done' : 'is-pending', actual && 'is-current']
              .filter(Boolean)
              .join(' ');
            return (
              <li key={paso.id}>
                <Link
                  href={paso.href}
                  className={clases || undefined}
                  aria-current={actual ? 'page' : undefined}
                  title={paso.completo ? 'Completo' : 'Pendiente'}
                >
                  {paso.completo ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                  {paso.title}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className='registration-steps'>
          {pasos.map((paso) => {
            const Icono = ICONO[paso.id];
            return (
              <li key={paso.id}>
                <Link href={paso.href} className={paso.completo ? 'is-done' : undefined}>
                  <Icono size={18} className='registration-step-icon' />
                  <span className='registration-step-text'>
                    <strong>{paso.title}</strong>
                    <small className='font-light'>{paso.progressText}</small>
                  </span>
                  <span className='registration-step-state'>
                    {paso.completo ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                    {paso.completo ? 'Completo' : 'Pendiente'}
                  </span>
                  <ChevronRight size={16} className='registration-step-go' />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default RegistrationProgress;
