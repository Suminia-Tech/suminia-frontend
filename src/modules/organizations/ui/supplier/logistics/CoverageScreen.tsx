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
  toCoverageForm,
  toCoverageRequest,
} from '../../../lib/logistics';
import type { CoverageKind, DestinationGroup, Scope } from '../../../model/logistics.types';
import { CityPicker } from '../../common/PlacePicker';
import DestinationGroupsEditor, { groupCardId, newGroup } from './DestinationGroupsEditor';
import { CoverageSummary } from './LogisticsSummary';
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
  const { drafts, setDraft } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveCoverageMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  /* Desde Horarios se llega con #grupos-de-destinos, cuando ya cargo. */
  useScrollToHash(!isLoading && Boolean(logistics));

  /* Agrega una tarjeta de grupo vacia y, cuando React la pinta, baja hasta
     ella y la resalta, como "Ver grupos" con la seccion. */
  const crearGrupo = () => {
    /* No se crea otro hasta terminar el anterior —con nombre y destinos—:
       se señala el que esta a medias. */
    const pendiente = form.groups.find(
      (g) => !g.isDefault && (!g.name.trim() || g.members.length === 0),
    );
    const grupo = pendiente ?? newGroup(form.groups);
    if (!pendiente) setForm({ ...form, groups: [...form.groups, grupo] });
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() =>
        scrollToAndHighlight(document.getElementById(groupCardId(grupo.id))),
      ),
    );
  };

  const bodegas = organization?.warehouses ?? [];
  const errores = coverageErrors(form, bodegas.length > 0);
  const hayErrores =
    Boolean(errores.origin) || Boolean(errores.form) || Object.keys(errores.groups).length > 0;

  /* Eliminar un grupo se lleva lo que lo usaba: sus destinos en la
     cobertura y, en los borradores de las otras pantallas, sus tarifas,
     tiempos y entregas el mismo dia. Las reglas ya guardadas las borra el
     backend al guardar la cobertura. */
  const cambiarGrupos = (groups: DestinationGroup[]) => {
    const quitados = new Set(
      form.groups.filter((g) => !groups.some((n) => n.id === g.id)).map((g) => g.id),
    );
    const vivo = (scope: Scope) => !scope.groupId || !quitados.has(scope.groupId);
    setForm({ ...form, groups, areas: form.areas.filter(vivo) });
    if (quitados.size === 0) return;
    if (drafts.rates) {
      setDraft('rates', { ...drafts.rates, rules: drafts.rates.rules.filter((r) => vivo(r.scope)) });
    }
    if (drafts.deliveryTimes) {
      setDraft('deliveryTimes', {
        ...drafts.deliveryTimes,
        rules: drafts.deliveryTimes.rules.filter((r) => vivo(r.scope)),
      });
    }
    if (drafts.schedule) {
      setDraft('schedule', {
        ...drafts.schedule,
        sameDayAreas: drafts.schedule.sameDayAreas.filter(vivo),
      });
    }
  };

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
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar cobertura'
      onSubmit={guardar}
      summary={<CoverageSummary form={form} warehouses={bodegas} />}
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
              onCreateGroup={crearGrupo}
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
            onClick={crearGrupo}
          >
            <Plus size={15} /> Crear grupo
          </button>
        }
      >
        <DestinationGroupsEditor
          groups={form.groups}
          errors={intento ? errores.groups : {}}
          onChange={cambiarGrupos}
        />
        <div className='alert alert-info mt-3 mb-0'>
          Los grupos son configuraciones logísticas de tu empresa, no una clasificación oficial.
        </div>
      </LogisticsSection>
    </LogisticsBlockFrame>
  );
};

export default CoverageScreen;
