'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { Panel } from '@/shared/ui';

import { useSaveScheduleMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  WEEKDAYS,
  scheduleErrors,
  toScheduleForm,
  toScheduleRequest,
  type ScheduleField,
  type ScheduleForm,
} from '../../../lib/logistics';
import LogisticsBlockFrame from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { ScopeListPicker } from './ScopePicker';

const YesNo = ({
  name,
  value,
  onChange,
}: {
  name: string;
  value: boolean | null;
  onChange: (value: boolean) => void;
}) => (
  <div className='yes-no'>
    {[
      { value: true, label: 'Sí' },
      { value: false, label: 'No' },
    ].map((option) => (
      <div className='form-check' key={option.label}>
        <input
          id={`${name}-${option.value ? 'si' : 'no'}`}
          type='radio'
          name={name}
          className='form-check-input'
          checked={value === option.value}
          onChange={() => onChange(option.value)}
        />
        <label className='form-check-label' htmlFor={`${name}-${option.value ? 'si' : 'no'}`}>
          {option.label}
        </label>
      </div>
    ))}
  </div>
);

const TimeField = ({
  id,
  label,
  help,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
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
      step={900}
      className='form-control'
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
    {help && <small className='font-light d-block'>{help}</small>}
    {error && <small className='text-danger d-block'>{error}</small>}
  </div>
);

export const ScheduleScreen = () => {
  const router = useRouter();
  const { organizationId, logistics, canEdit, isLoading, isError, error } = useSupplierLogistics();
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
    if (Object.keys(errores).length > 0 || !organizationId) return;
    try {
      await save({ id: organizationId, data: toScheduleRequest(form) }).unwrap();
      discardDraft();
      toast.success('Horarios y días de distribución guardados.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar el horario.'));
    }
  };

  return (
    <LogisticsBlockFrame
      block='schedule'
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar horarios'
      onSubmit={guardar}
    >
      <Panel
        title='Días y horario de operación'
        description='Hora de Colombia (America/Bogota). Los pedidos recibidos después de la hora límite se procesan el siguiente día de operación.'
      >
        <div className='form-grid'>
          <fieldset className='form-grid-full'>
            <legend className='form-label'>Días de operación</legend>
            <div className='yes-no'>
              {WEEKDAYS.map((dia) => (
                <div className='form-check' key={dia.value}>
                  <input
                    id={`dia-${dia.value}`}
                    type='checkbox'
                    className='form-check-input'
                    checked={form.operatingDays.includes(dia.value)}
                    onChange={() => alternarDia(dia.value)}
                  />
                  <label className='form-check-label' htmlFor={`dia-${dia.value}`} title={dia.long}>
                    {dia.short}
                  </label>
                </div>
              ))}
            </div>
            {ver('operatingDays') && (
              <small className='text-danger d-block'>{ver('operatingDays')}</small>
            )}
          </fieldset>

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
            help='Debe estar dentro del horario de operación.'
            value={form.cutoffTime}
            error={ver('cutoffTime')}
            onChange={(cutoffTime) => set({ cutoffTime })}
          />

          <fieldset className='form-grid-full'>
            <legend className='form-label'>¿Realizas despachos en días festivos?</legend>
            <YesNo
              name='festivos'
              value={form.dispatchOnHolidays}
              onChange={(dispatchOnHolidays) => set({ dispatchOnHolidays })}
            />
            {ver('dispatchOnHolidays') && (
              <small className='text-danger d-block'>{ver('dispatchOnHolidays')}</small>
            )}
          </fieldset>
        </div>
      </Panel>

      <Panel
        title='Entrega el mismo día'
        description='Opcional. Mejora el tiempo de entrega regular en los destinos que indiques, para los pedidos recibidos antes de la hora límite.'
      >
        <div className='form-grid'>
          <fieldset className='form-grid-full'>
            <legend className='form-label'>¿Ofreces entregas el mismo día?</legend>
            <YesNo
              name='mismo-dia'
              value={form.sameDayDelivery}
              onChange={(sameDayDelivery) => set({ sameDayDelivery })}
            />
            {ver('sameDayDelivery') && (
              <small className='text-danger d-block'>{ver('sameDayDelivery')}</small>
            )}
          </fieldset>

          {form.sameDayDelivery && (
            <>
              <div className='form-grid-full'>
                <ScopeListPicker
                  id='mismo-dia-destino'
                  label='Ciudades o grupos con entrega el mismo día'
                  values={form.sameDayAreas}
                  groups={grupos}
                  error={ver('sameDayAreas')}
                  onChange={(sameDayAreas) => set({ sameDayAreas })}
                />
              </div>
              <TimeField
                id='hora-mismo-dia'
                label='Hora límite para entrega el mismo día'
                help='Igual o anterior a la hora límite para procesar pedidos. Después de esta hora se aplica el tiempo de entrega regular.'
                value={form.sameDayCutoff}
                error={ver('sameDayCutoff')}
                onChange={(sameDayCutoff) => set({ sameDayCutoff })}
              />
            </>
          )}
        </div>
      </Panel>
    </LogisticsBlockFrame>
  );
};

export default ScheduleScreen;
