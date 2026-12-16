'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'react-feather';
import { toast } from 'react-toastify';

import { scrollToAndHighlight, useScrollToHash } from '@/shared/hooks/useScrollToHash';
import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveCoverageMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  GROUPS_SECTION,
  LOGISTICS_PATH,
  coverageErrors,
  groupUsage,
  toCoverageForm,
  toCoverageRequest,
} from '../../../lib/logistics';
import type { CoverageKind } from '../../../model/logistics.types';
import { CityPicker } from '../../common/PlacePicker';
import DestinationGroupsEditor, { newGroup } from './DestinationGroupsEditor';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { ScopeListPicker } from './ScopePicker';

const OPCIONES: { value: CoverageKind; label: string }[] = [
  { value: 'NATIONAL', label: 'Cobertura nacional' },
  { value: 'SPECIFIC', label: 'Destinos específicos' },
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

  /* Desde Horarios se llega con #grupos-de-destinos, cuando ya cargo. */
  useScrollToHash(!isLoading && Boolean(logistics));

  const bodegas = organization?.warehouses ?? [];
  const errores = coverageErrors(form, bodegas.length > 0);
  const hayErrores =
    Boolean(errores.origin) || Boolean(errores.form) || Object.keys(errores.groups).length > 0;

  /* Las reglas de las otras pantallas, con sus borradores si los hay: un
     grupo que usa una tarifa aun sin guardar tampoco se elimina. */
  const usos = (groupId: string) =>
    groupUsage(groupId, {
      coverage: form.coverageKind === 'SPECIFIC' ? form.areas : [],
      rates: drafts.rates ? drafts.rates.rules.map((r) => r.scope) : (logistics?.rates ?? []),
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
    if (!organizationId) return;
    if (hayErrores) {
      setSaveError(errores.origin ?? errores.form ?? 'Completa el nombre y los destinos de cada grupo.');
      return;
    }
    try {
      await save({ id: organizationId, data: toCoverageRequest(form) }).unwrap();
      discardDraft();
      toast.success('Cobertura de distribución guardada.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar la cobertura.'));
    }
  };

  return (
    <LogisticsBlockFrame
      block='coverage'
      organizationId={organizationId}
      logistics={logistics}
      hasWarehouses={bodegas.length > 0}
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar cobertura'
      onSubmit={guardar}
    >
      <LogisticsSection>
        <label className='form-label' htmlFor='cobertura-origen'>
          Ciudad de origen / centro de distribución
        </label>
        <select
          id='cobertura-origen'
          className='form-control'
          value={form.originWarehouseId}
          disabled={bodegas.length === 0}
          onChange={(event) => setForm({ ...form, originWarehouseId: event.target.value })}
        >
          <option value=''>
            {bodegas.length ? 'Elige la bodega de despacho' : 'Sin bodegas registradas'}
          </option>
          {bodegas.map((bodega) => (
            <option key={bodega.id} value={bodega.id}>
              {bodega.city}
              {bodega.department && bodega.department !== bodega.city ? `, ${bodega.department}` : ''}
              {bodega.name ? ` · ${bodega.name}` : ''}
            </option>
          ))}
        </select>
        {bodegas.length === 0 && (
          <small className='font-light d-block mt-1'>
            Registra tus bodegas en <Link href='/supplier/account/company'>Datos generales</Link>.
          </small>
        )}
        {intento && errores.origin && <small className='text-danger d-block'>{errores.origin}</small>}
      </LogisticsSection>

      <LogisticsSection title='¿Dónde realizas entregas?'>
        <div className='yes-no'>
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
              </label>
            </div>
          ))}
        </div>

        {form.coverageKind === 'SPECIFIC' && (
          <div className='mt-3'>
            <ScopeListPicker
              id='cobertura-destino'
              label='Selecciona los destinos cubiertos'
              values={form.areas}
              groups={form.groups}
              onChange={(areas) => setForm({ ...form, areas })}
              onViewGroups={() => scrollToAndHighlight(document.getElementById(GROUPS_SECTION))}
            />
          </div>
        )}

        <div className='mt-3'>
          <CityPicker
            id='cobertura-excluido'
            label='Destinos excluidos (opcional)'
            values={form.exclusions}
            onChange={(exclusions) => setForm({ ...form, exclusions })}
          />
        </div>
        {intento && errores.form && <small className='text-danger d-block mt-2'>{errores.form}</small>}
      </LogisticsSection>

      <LogisticsSection
        id={GROUPS_SECTION}
        title='Grupos de destinos'
        description='Utiliza grupos reutilizables para configurar tarifas y tiempos sin repetir ciudades.'
        action={
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => setForm({ ...form, groups: [...form.groups, newGroup(form.groups)] })}
          >
            <Plus size={15} /> Crear grupo
          </button>
        }
      >
        <DestinationGroupsEditor
          groups={form.groups}
          errors={intento ? errores.groups : {}}
          usage={usos}
          onChange={(groups) => setForm({ ...form, groups })}
        />
        <div className='alert alert-info mt-3 mb-0'>
          Los grupos son configuraciones logísticas de tu empresa, no una clasificación oficial.
        </div>
      </LogisticsSection>
    </LogisticsBlockFrame>
  );
};

export default CoverageScreen;
