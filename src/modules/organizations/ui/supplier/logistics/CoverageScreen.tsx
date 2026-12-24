'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CheckCircle, ChevronDown, ChevronRight, Globe, Layers, MapPin, Slash } from 'react-feather';
import { toast } from 'react-toastify';

import { scrollToAndHighlight } from '@/shared/hooks/useScrollToHash';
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
import { groupCardId, newGroup } from './DestinationGroupsEditor';
import DestinationGroupsModal from './DestinationGroupsModal';
import { CoverageSummary } from './LogisticsSummary';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { ScopeListPicker } from './ScopePicker';

const OPCIONES: { value: CoverageKind; label: string; detail: string; icon: typeof Globe }[] = [
  {
    value: 'NATIONAL',
    label: 'Cobertura nacional',
    detail: 'Todos los municipios de Colombia',
    icon: Globe,
  },
  {
    value: 'SPECIFIC',
    label: 'Destinos específicos',
    detail: 'Departamentos, municipios o grupos seleccionados',
    icon: MapPin,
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
  const { drafts, setDraft } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveCoverageMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [gruposAbiertos, setGruposAbiertos] = useState(false);
  /* Plegados: la cabecera ya dice cuantos hay. */
  const [exclusionesAbiertas, setExclusionesAbiertas] = useState(false);

  /* Desde Horarios se llega con #grupos-de-destinos: abre los grupos cuando
     la pantalla ya cargo. */
  const cargada = !isLoading && Boolean(logistics);
  useEffect(() => {
    if (!cargada) return;
    const cuadro = window.requestAnimationFrame(() => {
      if (window.location.hash === `#${GROUPS_SECTION}`) setGruposAbiertos(true);
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [cargada]);

  /* Abre los grupos con una tarjeta vacia y, cuando el modal la pinta, baja
     hasta ella y la resalta. */
  const crearGrupo = () => {
    /* No se crea otro hasta terminar el anterior —con nombre y destinos—:
       se señala el que esta a medias. */
    const pendiente = form.groups.find(
      (g) => !g.isDefault && (!g.name.trim() || g.members.length === 0),
    );
    const grupo = pendiente ?? newGroup(form.groups);
    if (!pendiente) setForm({ ...form, groups: [...form.groups, grupo] });
    const yaAbierto = gruposAbiertos;
    setGruposAbiertos(true);
    /* Si el modal se esta abriendo, se espera a que termine su animacion. */
    window.setTimeout(
      () => scrollToAndHighlight(document.getElementById(groupCardId(grupo.id))),
      yaAbierto ? 30 : 320,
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
      if (!errores.origin && !errores.form) setGruposAbiertos(true);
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

      <LogisticsSection
        title='¿Dónde realizas entregas?'
        action={
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => setGruposAbiertos(true)}
          >
            <Layers size={15} /> Administrar grupos
          </button>
        }
      >
        <div className='coverage-kind-options' role='radiogroup' aria-label='Tipo de cobertura'>
          {OPCIONES.map(({ value, label, detail, icon: Icono }) => {
            const elegida = form.coverageKind === value;
            return (
              <button
                type='button'
                key={value}
                role='radio'
                aria-checked={elegida}
                className={elegida ? 'coverage-kind-option is-selected' : 'coverage-kind-option'}
                onClick={() => setForm({ ...form, coverageKind: value })}
              >
                <span className='coverage-kind-head'>
                  <Icono size={18} />
                  {elegida ? <CheckCircle size={18} /> : <span className='coverage-kind-dot' />}
                </span>
                <strong>{label}</strong>
                <small className='font-light'>{detail}</small>
              </button>
            );
          })}
        </div>

        {form.coverageKind === 'SPECIFIC' && (
          <div className='mt-4'>
            <ScopeListPicker
              id='cobertura-destino'
              label='Selecciona los destinos cubiertos'
              values={form.areas}
              groups={form.groups}
              onChange={(areas) => setForm({ ...form, areas })}
              onCreateGroup={crearGrupo}
            />
          </div>
        )}

        <div className='coverage-collapsible'>
          <button
            type='button'
            className='coverage-collapsible-head'
            aria-expanded={exclusionesAbiertas}
            onClick={() => setExclusionesAbiertas(!exclusionesAbiertas)}
          >
            <Slash size={16} />
            <span>
              <strong>Destinos excluidos</strong>
              <small className='font-light d-block'>
                {form.exclusions.length === 0
                  ? 'Sin exclusiones'
                  : `${form.exclusions.length} ${form.exclusions.length === 1 ? 'destino excluido' : 'destinos excluidos'}`}
              </small>
            </span>
            {exclusionesAbiertas ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          {exclusionesAbiertas && (
            <div className='coverage-collapsible-body'>
              <CityPicker
                id='cobertura-excluido'
                label='Departamento o municipio'
                allowWholeDepartment
                values={form.exclusions}
                onChange={(exclusions) => setForm({ ...form, exclusions })}
              />
            </div>
          )}
        </div>
        {intento && errores.form && <small className='text-danger d-block mt-2'>{errores.form}</small>}
      </LogisticsSection>

      <DestinationGroupsModal
        isOpen={gruposAbiertos}
        groups={form.groups}
        errors={intento ? errores.groups : {}}
        onChange={cambiarGrupos}
        onCreateGroup={crearGrupo}
        onClose={() => setGruposAbiertos(false)}
      />
    </LogisticsBlockFrame>
  );
};

export default CoverageScreen;
