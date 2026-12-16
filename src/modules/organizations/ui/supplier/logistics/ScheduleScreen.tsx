'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveScheduleMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  GROUPS_SECTION,
  LOGISTICS_PATH,
  WEEKDAYS,
  blockPath,
  scheduleErrors,
  toScheduleForm,
  toScheduleRequest,
  type ScheduleField,
  type ScheduleForm,
} from '../../../lib/logistics';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { ScopeListPicker } from './ScopePicker';

const TimeField = ({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) => (
  <div>
    <label className='form-label' htmlFor={id}>
      {label}
    </label>
    <input
      id={id}
      type='time'
      className='form-control'
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
    {error && <small className='text-danger d-block'>{error}</small>}
  </div>
);

const Casilla = ({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) => (
  <div className='form-check'>
    <input
      id={id}
      type='checkbox'
      className='form-check-input'
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
    <label className='form-check-label' htmlFor={id}>
      {label}
    </label>
  </div>
);

export const ScheduleScreen = () => {
  const router = useRouter();
  const { organizationId, organization, logistics, canEdit, isLoading, isError, error } =
    useSupplierLogistics();
  const { form, setForm, dirty, discardDraft } = useLogisticsForm(
    'schedule',
    logistics,
    toScheduleForm,
  );
  const { drafts } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveScheduleMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const grupos = drafts.coverage?.groups ?? logistics?.groups ?? [];
  const errores = scheduleErrors(form);
  const ver = (campo: ScheduleField) => (intento ? errores[campo] : undefined);
  const set = (patch: Partial<ScheduleForm>) => setForm({ ...form, ...patch });

  const alternarDia = (dia: number) =>
    set({
      operatingDays: form.operatingDays.includes(dia)
        ? form.operatingDays.filter((d) => d !== dia)
        : [...form.operatingDays, dia],
    });

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (!organizationId) return;
    if (Object.keys(errores).length > 0) {
      setSaveError(
        errores.sameDayAreas || errores.sameDayCutoff
          ? 'Verifica destinos y hora límite de entrega el mismo día.'
          : 'Revisa días y horarios de operación.',
      );
      return;
    }
    try {
      await save({ id: organizationId, data: toScheduleRequest(form) }).unwrap();
      discardDraft();
      toast.success('Horarios y días de distribución guardados.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar los horarios.'));
    }
  };

  return (
    <LogisticsBlockFrame
      block='schedule'
      organizationId={organizationId}
      logistics={logistics}
      hasWarehouses={Boolean(organization?.warehouses?.length)}
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar horarios'
      onSubmit={guardar}
    >
      <LogisticsSection
        title='Días de operación'
        description='Selecciona los días en los que recibes y procesas pedidos para despacho.'
      >
        <div className='logistics-days'>
          {WEEKDAYS.map((dia) => (
            <label key={dia.value} className='logistics-day' title={dia.long}>
              <input
                type='checkbox'
                className='form-check-input'
                checked={form.operatingDays.includes(dia.value)}
                onChange={() => alternarDia(dia.value)}
              />
              {dia.short}
            </label>
          ))}
        </div>
        {ver('operatingDays') && <small className='text-danger d-block'>{ver('operatingDays')}</small>}

        <div className='logistics-times'>
          <TimeField
            id='hora-inicio'
            label='Hora de inicio'
            value={form.openingTime}
            error={ver('openingTime')}
            onChange={(openingTime) => set({ openingTime })}
          />
          <TimeField
            id='hora-cierre'
            label='Hora de cierre'
            value={form.closingTime}
            error={ver('closingTime')}
            onChange={(closingTime) => set({ closingTime })}
          />
          <TimeField
            id='hora-limite'
            label='Hora límite para procesar pedidos del día'
            value={form.cutoffTime}
            error={ver('cutoffTime')}
            onChange={(cutoffTime) => set({ cutoffTime })}
          />
        </div>

        <Casilla
          id='festivos'
          label='Opera en días festivos'
          checked={form.dispatchOnHolidays}
          onChange={(dispatchOnHolidays) => set({ dispatchOnHolidays })}
        />
      </LogisticsSection>

      <LogisticsSection
        title='Entregas el mismo día'
        description='Configura los destinos y la hora máxima de recepción de pedidos que pueden llegar ese día.'
      >
        <Casilla
          id='mismo-dia'
          label='Ofrezco entregas el mismo día'
          checked={form.sameDayDelivery}
          onChange={(sameDayDelivery) => set({ sameDayDelivery })}
        />

        {form.sameDayDelivery && (
          <>
            <div className='mt-3'>
              <ScopeListPicker
                id='mismo-dia-destino'
                label='Ciudades o grupos con entrega el mismo día'
                values={form.sameDayAreas}
                groups={grupos}
                error={ver('sameDayAreas')}
                onChange={(sameDayAreas) => set({ sameDayAreas })}
                viewGroupsHref={`${blockPath('coverage')}#${GROUPS_SECTION}`}
              />
            </div>
            <div className='logistics-times'>
              <TimeField
                id='hora-mismo-dia'
                label='¿Hasta qué hora recibes pedidos para entrega el mismo día?'
                value={form.sameDayCutoff}
                error={ver('sameDayCutoff')}
                onChange={(sameDayCutoff) => set({ sameDayCutoff })}
              />
            </div>
            <div className='alert alert-info mb-0'>
              Los pedidos recibidos después de la hora límite se procesan según el calendario
              operativo y el plazo regular configurado. Zona horaria: Colombia.
            </div>
          </>
        )}
      </LogisticsSection>
    </LogisticsBlockFrame>
  );
};

export default ScheduleScreen;
