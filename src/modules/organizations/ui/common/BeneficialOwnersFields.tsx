'use client';

import type { ReactNode } from 'react';
import { Plus, X } from 'react-feather';

import { COUNTRY_OPTIONS } from '@/shared/lib/countries';
import { Panel } from '@/shared/ui';

import type {
  BeneficialOwner,
  BeneficialOwnerCriterion,
  IdentificationType,
} from '../../model/organization.types';

/* Los beneficiarios finales de la empresa, en la declaracion.

   Suminia tiene que saber quien esta detras de la empresa a la que le compra
   o le vende, por control de riesgo. Se informan de una de dos formas:
   diligenciados aqui, una tarjeta por persona, o en un documento que ya los
   identifica —certificado, composicion accionaria, Excel o reporte del RUB—.
   Antes se pedia la composicion accionaria, sociedad por sociedad; lo que la
   norma pide es la persona natural que esta al final, y eso es lo que se
   registra. */

export type OwnersMode = 'MANUAL' | 'DOCUMENT';

type YesNo = '' | 'yes' | 'no';

export interface OwnerValues {
  name: string;
  idType: IdentificationType;
  idNumber: string;
  nationality: string;
  criteria: BeneficialOwnerCriterion[];
  /** Texto mientras se escribe: "33,5". */
  ownership: string;
  isPep: YesNo;
}

export const ID_TYPE_OPTIONS: { value: IdentificationType; label: string }[] = [
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'PASSPORT', label: 'Pasaporte' },
  { value: 'NIT', label: 'NIT' },
  { value: 'OTHER', label: 'Otro' },
];

/* Los criterios de la Resolucion 164 de 2021 de la DIAN, con su texto
   completo: quien diligencia tiene que poder reconocer el suyo sin ir a la
   norma. */
export const CRITERIA_OPTIONS: { value: BeneficialOwnerCriterion; label: string }[] = [
  {
    value: 'OWNERSHIP',
    label: 'Participación igual o superior al 5 % del capital o de los derechos de voto',
  },
  {
    value: 'BENEFIT',
    label: 'Beneficio igual o superior al 5 % de los rendimientos, utilidades o activos',
  },
  { value: 'CONTROL', label: 'Control directo o indirecto sobre la empresa' },
  {
    value: 'MANAGEMENT',
    label: 'Cargo de mayor autoridad en la gestión, cuando ninguna persona cumple los anteriores',
  },
];

export const CRITERION_LABEL: Record<BeneficialOwnerCriterion, string> = {
  OWNERSHIP: 'Participación en el capital',
  BENEFIT: 'Beneficio económico',
  CONTROL: 'Control',
  MANAGEMENT: 'Cargo de mayor autoridad',
};

/* Lo que se acepta como documento, en lista: es lo primero que se pregunta
   quien elige adjuntar. */
const ACCEPTED_DOCUMENTS = [
  'Certificación de beneficiarios finales.',
  'Certificación de composición accionaria que incluya los beneficiarios finales.',
  'Archivo Excel con la información requerida de los beneficiarios finales.',
  'Reporte del RUB, siempre que contenga la información necesaria para su validación.',
];

const MAX_OWNERS = 30;

export const emptyOwner = (): OwnerValues => ({
  name: '',
  idType: 'CC',
  idNumber: '',
  nationality: 'CO',
  criteria: [],
  ownership: '',
  isPep: '',
});

/* Una fila guardada, para volver a editarla. Una de antes de este cambio no
   trae nacionalidad, criterio ni PEP: se dejan por diligenciar. */
export const toOwnerValues = (owner: BeneficialOwner): OwnerValues => ({
  name: owner.name,
  idType: owner.idType,
  idNumber: owner.idNumber,
  nationality: owner.nationality ?? '',
  criteria: owner.criteria ?? [],
  ownership: owner.ownership == null ? '' : String(owner.ownership).replace('.', ','),
  isPep: owner.isPep === undefined ? '' : owner.isPep ? 'yes' : 'no',
});

/* "33,5" o "33.5" → 33.5; nulo si no es un numero. */
export const parseOwnership = (texto: string): number | null => {
  const n = Number(texto.replace(',', '.').trim());
  return texto.trim() && Number.isFinite(n) ? n : null;
};

/* Lo que falta en cada fila, por su posicion; vacio si esta completa. */
export const ownerErrorsOf = (owners: OwnerValues[]): Record<number, string> => {
  const errors: Record<number, string> = {};
  owners.forEach((owner, index) => {
    const pct = parseOwnership(owner.ownership);
    if (!owner.name.trim() || !owner.idNumber.trim() || !owner.nationality) {
      errors[index] = 'Completa el nombre, la identificación y la nacionalidad.';
    } else if (owner.criteria.length === 0) {
      errors[index] = 'Selecciona al menos un criterio de identificación.';
    } else if (owner.criteria.includes('OWNERSHIP') && (pct === null || pct <= 0 || pct > 100)) {
      errors[index] = 'Indica el porcentaje de participación, entre 0 y 100 %.';
    } else if (!owner.isPep) {
      errors[index] = 'Indica si es una persona expuesta políticamente (PEP).';
    }
  });
  return errors;
};

const BeneficialOwnersFields = ({
  mode,
  onModeChange,
  owners,
  onChange,
  errors,
  emptyError,
  document,
}: {
  mode: OwnersMode;
  onModeChange: (mode: OwnersMode) => void;
  owners: OwnerValues[];
  onChange: (owners: OwnerValues[]) => void;
  errors: Record<number, string>;
  /** Cuando no hay ninguna fila, o falta el documento. */
  emptyError?: string;
  /** El hueco del documento, que sube y lista quien conoce la empresa. */
  document: ReactNode;
}) => {
  const cambiar = (index: number, patch: Partial<OwnerValues>) =>
    onChange(owners.map((owner, i) => (i === index ? { ...owner, ...patch } : owner)));

  const alternar = (index: number, criterion: BeneficialOwnerCriterion) => {
    const actuales = owners[index].criteria;
    cambiar(index, {
      criteria: actuales.includes(criterion)
        ? actuales.filter((item) => item !== criterion)
        : [...actuales, criterion],
    });
  };

  return (
    <Panel
      title='Identificación de beneficiarios finales'
      description='Registra las personas naturales que, directa o indirectamente, ejercen la propiedad, el control o reciben beneficios económicos de tu empresa, de acuerdo con la normativa vigente.'
    >
      <fieldset className='mb-3'>
        <legend className='form-label'>¿Cómo deseas suministrar esta información?</legend>
        <div className='yes-no'>
          {(
            [
              { value: 'MANUAL', label: 'Diligenciar manualmente' },
              { value: 'DOCUMENT', label: 'Adjuntar documento' },
            ] as const
          ).map((option) => (
            <div className='form-check' key={option.value}>
              <input
                id={`beneficiarios-${option.value}`}
                type='radio'
                name='beneficiarios-modo'
                className='form-check-input'
                checked={mode === option.value}
                onChange={() => onModeChange(option.value)}
              />
              <label className='form-check-label' htmlFor={`beneficiarios-${option.value}`}>
                {option.label}
              </label>
            </div>
          ))}
        </div>
      </fieldset>

      {mode === 'MANUAL' ? (
        <div className='form-grid'>
          {owners.map((owner, index) => {
            const id = (field: string) => `beneficiario-${index}-${field}`;
            const porParticipacion = owner.criteria.includes('OWNERSHIP');

            return (
              <fieldset className='form-grid-full contact-area' key={index}>
                <div className='contact-area-head'>
                  <span className='form-group-title'>
                    {owner.name.trim() || `Beneficiario final ${index + 1}`}
                  </span>
                  {owners.length > 1 && (
                    <button
                      type='button'
                      className='btn btn-outline-secondary btn-sm'
                      aria-label='Quitar beneficiario final'
                      title='Quitar beneficiario final'
                      onClick={() => onChange(owners.filter((_, i) => i !== index))}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
                <div className='form-grid'>
                  <div className='form-grid-full'>
                    <label className='form-label' htmlFor={id('nombre')}>
                      Nombres y apellidos
                    </label>
                    <input
                      id={id('nombre')}
                      type='text'
                      className='form-control'
                      maxLength={180}
                      value={owner.name}
                      onChange={(event) => cambiar(index, { name: event.target.value })}
                    />
                  </div>
                  <div>
                    <label className='form-label' htmlFor={id('tipo')}>
                      Tipo de documento
                    </label>
                    <select
                      id={id('tipo')}
                      className='form-control'
                      value={owner.idType}
                      onChange={(event) =>
                        cambiar(index, { idType: event.target.value as IdentificationType })
                      }
                    >
                      {ID_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className='form-label' htmlFor={id('numero')}>
                      Número de identificación
                    </label>
                    <input
                      id={id('numero')}
                      type='text'
                      className='form-control'
                      maxLength={30}
                      value={owner.idNumber}
                      onChange={(event) =>
                        cambiar(index, {
                          idNumber: event.target.value.replace(/[^0-9A-Za-z-]/g, ''),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className='form-label' htmlFor={id('nacionalidad')}>
                      Nacionalidad
                    </label>
                    <select
                      id={id('nacionalidad')}
                      className='form-control'
                      value={owner.nationality}
                      onChange={(event) => cambiar(index, { nationality: event.target.value })}
                    >
                      <option value=''>Selecciona la nacionalidad</option>
                      {COUNTRY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {/* Solo cuando lo es por su parte del capital: a quien lo es
                      por control no le corresponde un porcentaje. */}
                  {porParticipacion && (
                    <div>
                      <label className='form-label' htmlFor={id('participacion')}>
                        Porcentaje de participación
                      </label>
                      <input
                        id={id('participacion')}
                        type='text'
                        inputMode='decimal'
                        className='form-control'
                        placeholder='60'
                        value={owner.ownership}
                        onChange={(event) =>
                          cambiar(index, { ownership: event.target.value.replace(/[^\d.,]/g, '') })
                        }
                      />
                    </div>
                  )}
                  <fieldset className='form-grid-full'>
                    <legend className='form-label'>Criterio de identificación</legend>
                    <div className='check-grid'>
                      {CRITERIA_OPTIONS.map((option) => (
                        <div className='form-check' key={option.value}>
                          <input
                            id={id(`criterio-${option.value}`)}
                            type='checkbox'
                            className='form-check-input'
                            checked={owner.criteria.includes(option.value)}
                            onChange={() => alternar(index, option.value)}
                          />
                          <label
                            className='form-check-label'
                            htmlFor={id(`criterio-${option.value}`)}
                          >
                            {option.label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className='form-grid-full'>
                    <legend className='form-label'>
                      ¿Es una persona expuesta políticamente (PEP)?
                    </legend>
                    <div className='yes-no'>
                      {(
                        [
                          { value: 'yes', label: 'Sí' },
                          { value: 'no', label: 'No' },
                        ] as const
                      ).map((option) => (
                        <div className='form-check' key={option.value}>
                          <input
                            id={id(`pep-${option.value}`)}
                            type='radio'
                            name={id('pep')}
                            className='form-check-input'
                            checked={owner.isPep === option.value}
                            onChange={() => cambiar(index, { isPep: option.value })}
                          />
                          <label className='form-check-label' htmlFor={id(`pep-${option.value}`)}>
                            {option.label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </fieldset>
                </div>
                {errors[index] && <small className='text-danger'>{errors[index]}</small>}
              </fieldset>
            );
          })}

          {owners.length === 0 && emptyError && (
            <small className='text-danger form-grid-full'>{emptyError}</small>
          )}

          {owners.length < MAX_OWNERS && (
            <div className='form-grid-full'>
              <button
                type='button'
                className='btn btn-outline-secondary btn-sm btn-with-icon'
                onClick={() => onChange([...owners, emptyOwner()])}
              >
                <Plus size={15} /> Agregar beneficiario final
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className='beneficial-owners-document'>
          <p className='font-light'>
            Adjunta un documento actualizado que permita identificar a los beneficiarios
            finales de tu empresa.
          </p>
          <p className='form-label mb-1'>Documentos aceptados:</p>
          <ul className='missing-list mb-3'>
            {ACCEPTED_DOCUMENTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {document}
          <small className='font-light d-block mt-2'>
            Formatos permitidos: PDF, XLS y XLSX.
          </small>
          {emptyError && <small className='text-danger d-block'>{emptyError}</small>}
        </div>
      )}
    </Panel>
  );
};

export default BeneficialOwnersFields;
