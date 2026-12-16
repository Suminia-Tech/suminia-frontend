'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { Panel } from '@/shared/ui';

import { useSaveCoverageMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  coverageErrors,
  groupUsage,
  toCoverageForm,
  toCoverageRequest,
} from '../../../lib/logistics';
import type { CoverageKind } from '../../../model/logistics.types';
import { CityPicker } from '../../common/PlacePicker';
import DestinationGroupsEditor from './DestinationGroupsEditor';
import LogisticsBlockFrame from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { ScopeListPicker } from './ScopePicker';

const OPCIONES: { value: CoverageKind; label: string; help: string }[] = [
  {
    value: 'NATIONAL',
    label: 'Cobertura nacional',
    help: 'Todos los municipios del país, salvo los que excluyas.',
  },
  {
    value: 'SPECIFIC',
    label: 'Destinos específicos',
    help: 'Solo los departamentos, municipios o grupos que selecciones.',
  },
];

export const CoverageScreen = () => {
  const router = useRouter();
  const { organizationId, organization, logistics, canEdit, isLoading, isError, error } =
    useSupplierLogistics();
  const { form, setForm, dirty, discardDraft } = useLogisticsForm(
    'coverage',
    logistics,
    toCoverageForm,
  );
  const { drafts } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveCoverageMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const errores = coverageErrors(form);
  const hayErrores = Boolean(errores.form) || Object.keys(errores.groups).length > 0;

  /* Las reglas de las otras pantallas, con sus borradores si los hay: un
     grupo que usa una tarifa aun sin guardar tampoco se elimina. */
  const usos = (groupId: string) =>
    groupUsage(groupId, {
      coverage: form.coverageKind === 'SPECIFIC' ? form.areas : [],
      rates: drafts.rates
        ? drafts.rates.rules.map((r) => r.scope)
        : (logistics?.rates ?? []),
      deliveryTimes: drafts.deliveryTimes
        ? drafts.deliveryTimes.rules.map((r) => r.scope)
        : (logistics?.deliveryRules ?? []),
      sameDay: drafts.schedule
        ? drafts.schedule.sameDayAreas
        : (logistics?.schedule?.sameDayAreas ?? []),
    });

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (hayErrores || !organizationId) return;
    try {
      await save({ id: organizationId, data: toCoverageRequest(form) }).unwrap();
      discardDraft();
      toast.success('Cobertura de distribución guardada.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar la cobertura.'));
    }
  };

  const bodegas = organization?.warehouses ?? [];

  return (
    <LogisticsBlockFrame
      block='coverage'
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar cobertura'
      onSubmit={guardar}
    >
      <Panel
        title='Origen de los despachos'
        description='Las bodegas desde las que despachas. Estas condiciones aplican a todas ellas.'
      >
        {bodegas.length ? (
          <ul className='data-list'>
            {bodegas.map((bodega, indice) => (
              <li key={bodega.id}>
                <span className='font-light'>{bodega.name ?? `Bodega ${indice + 1}`}</span>
                <span>
                  {bodega.city}
                  {bodega.department && bodega.department !== bodega.city
                    ? `, ${bodega.department}`
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className='font-light mb-0'>Tu empresa aún no ha registrado bodegas.</p>
        )}
        <p className='font-light mb-0 mt-2'>
          Las bodegas se registran en{' '}
          <Link href='/supplier/account/company'>Datos generales</Link>.
        </p>
      </Panel>

      <Panel title='¿Dónde realizas entregas?'>
        <div className='form-grid'>
          <fieldset className='form-grid-full'>
            <legend className='visually-hidden'>¿Dónde realizas entregas?</legend>
            <div className='option-list'>
              {OPCIONES.map((option) => (
                <div className='form-check' key={option.value}>
                  <input
                    id={`cobertura-${option.value}`}
                    type='radio'
                    name='cobertura'
                    className='form-check-input'
                    checked={form.coverageKind === option.value}
                    onChange={() => setForm({ ...form, coverageKind: option.value })}
                  />
                  <label className='form-check-label' htmlFor={`cobertura-${option.value}`}>
                    {option.label}
                    <small className='font-light d-block'>{option.help}</small>
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          {form.coverageKind === 'SPECIFIC' && (
            <div className='form-grid-full'>
              <ScopeListPicker
                id='cobertura-destino'
                label='Destinos cubiertos'
                help='Departamentos, municipios o grupos en los que realizas entregas.'
                values={form.areas}
                groups={form.groups}
                onChange={(areas) => setForm({ ...form, areas })}
              />
            </div>
          )}

          <div className='form-grid-full'>
            <CityPicker
              id='cobertura-excluido'
              label='Destinos excluidos (opcional)'
              help='Municipios en los que no realizas entregas. La exclusión prevalece sobre cualquier tarifa o tiempo configurado.'
              values={form.exclusions}
              onChange={(exclusions) => setForm({ ...form, exclusions })}
            />
          </div>

          {intento && errores.form && (
            <small className='text-danger form-grid-full'>{errores.form}</small>
          )}
        </div>
      </Panel>

      <Panel
        title='Grupos de destinos'
        description='Conjuntos de destinos para configurar tarifas, tiempos y horarios sin repetir ciudades. Son configuraciones logísticas de tu empresa, no una clasificación oficial.'
      >
        <div className='form-grid'>
          <DestinationGroupsEditor
            groups={form.groups}
            errors={intento ? errores.groups : {}}
            usage={usos}
            onChange={(groups) => setForm({ ...form, groups })}
          />
        </div>
      </Panel>
    </LogisticsBlockFrame>
  );
};

export default CoverageScreen;
