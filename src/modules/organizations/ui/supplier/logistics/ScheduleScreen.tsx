'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Info } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveScheduleMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  WEEKDAYS,
  formatHour,
  hoursOfDay,
  operatingDaysInOrder,
  scheduleErrors,
  toScheduleForm,
  toScheduleRequest,
  type ScheduleField,
  type ScheduleForm,
} from '../../../lib/logistics';
import type { DayHours } from '../../../model/logistics.types';
import { ScheduleSummary } from './LogisticsSummary';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { ScopeTabsPicker } from './ScopePicker';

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

const HORAS_DEL_DIA = [
  { campo: 'openingTime', label: 'Hora de inicio' },
  { campo: 'closingTime', label: 'Hora de cierre' },
  { campo: 'cutoffTime', label: 'Hora límite de procesamiento' },
] as const;

/* De 6:00 a. m. a 8:00 p. m., cada media hora. La hora guardada se conserva
   aunque no caiga en la lista. */
const HORAS_LIMITE = Array.from({ length: 29 }, (_, i) => {
  const minutos = 6 * 60 + i * 30;
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
});

const horasLimite = (actual: string) =>
  actual && !HORAS_LIMITE.includes(actual) ? [actual, ...HORAS_LIMITE].sort() : HORAS_LIMITE;

export const ScheduleScreen = () => {
  const router = useRouter();
  const { organizationId, logistics, canEdit, isLoading, isError, error } =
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

  const alternarEntrega = (dia: number) =>
    set({
      deliveryDays: form.deliveryDays.includes(dia)
        ? form.deliveryDays.filter((d) => d !== dia)
        : [...form.deliveryDays, dia],
    });

  /* Editar un dia crea su entrada a partir del general. */
  const setDia = (dia: number, patch: Partial<DayHours>) =>
    set({
      dayHours: [
        ...form.dayHours.filter((h) => h.day !== dia),
        { ...hoursOfDay(form, dia), ...patch },
      ],
    });

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (!organizationId) return;
    if (Object.keys(errores).length > 0) {
      setSaveError(
        errores.sameDayAreas || errores.sameDayCutoff
          ? 'Verifica destinos y hora límite de entrega el mismo día.'
          : errores.deliveryDays
            ? errores.deliveryDays
            : 'Revisa días y horarios de operación.',
      );
      return;
    }
    try {
      await save({ id: organizationId, data: toScheduleRequest(form) }).unwrap();
      discardDraft();
      toast.success('Días y horarios de operación guardados.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar los horarios.'));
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
      summary={<ScheduleSummary form={form} groups={grupos} />}
    >
      <LogisticsSection
        title='Días de operación'
        description='Selecciona los días en los que tu empresa procesa órdenes de compra.'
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

        <div className='option-list mt-3'>
          <Casilla
            id='horarios-por-dia'
            label='Configurar horarios diferentes según el día'
            checked={form.differentHours}
            onChange={(differentHours) => set({ differentHours })}
          />
          {form.differentHours && (
            <div className='catalog-panel day-hours'>
              <table className='catalog-table'>
                <thead>
                  <tr>
                    <th>Día</th>
                    <th>Hora de inicio</th>
                    <th>Hora de cierre</th>
                    <th>Hora límite de procesamiento</th>
                  </tr>
                </thead>
                <tbody>
                  {operatingDaysInOrder(form).map((d) => {
                    const h = hoursOfDay(form, d.value);
                    return (
                      <tr key={d.value}>
                        <td className='text-capitalize'>
                          <strong>{d.long}</strong>
                        </td>
                        {HORAS_DEL_DIA.map(({ campo, label }) => (
                          <td key={campo}>
                            <input
                              type='time'
                              className='form-control'
                              aria-label={`${label}, ${d.long}`}
                              value={h[campo]}
                              onChange={(event) => setDia(d.value, { [campo]: event.target.value })}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {ver('dayHours') && <small className='text-danger d-block'>{ver('dayHours')}</small>}
          <Casilla
            id='festivos'
            label='Procesamos órdenes de compra en días festivos'
            checked={form.dispatchOnHolidays}
            onChange={(dispatchOnHolidays) => set({ dispatchOnHolidays })}
          />
        </div>
      </LogisticsSection>

      <LogisticsSection title='Días de entrega'>
        <span className='form-label d-block'>
          ¿Realizas entregas los mismos días en los que procesas órdenes de compra?
        </span>
        <div className='yes-no'>
          {[
            { value: true, label: 'Sí' },
            { value: false, label: 'No' },
          ].map((o) => (
            <div className='form-check' key={o.label}>
              <input
                id={`entrega-mismos-dias-${o.value}`}
                type='radio'
                name='entrega-mismos-dias'
                className='form-check-input'
                checked={form.deliversOnOperatingDays === o.value}
                onChange={() =>
                  set({
                    deliversOnOperatingDays: o.value,
                    /* Al pasar a "No", arranca con los de operacion para
                       quitar los que no aplican. */
                    deliveryDays:
                      !o.value && form.deliveryDays.length === 0
                        ? form.operatingDays
                        : form.deliveryDays,
                  })
                }
              />
              <label className='form-check-label' htmlFor={`entrega-mismos-dias-${o.value}`}>
                {o.label}
              </label>
            </div>
          ))}
        </div>
        {!form.deliversOnOperatingDays && (
          <>
            <span className='form-label d-block mt-3'>Días en los que realizas entregas</span>
            <div className='logistics-days'>
              {WEEKDAYS.map((dia) => (
                <label key={dia.value} className='logistics-day' title={dia.long}>
                  <input
                    type='checkbox'
                    className='form-check-input'
                    checked={form.deliveryDays.includes(dia.value)}
                    onChange={() => alternarEntrega(dia.value)}
                  />
                  {dia.short}
                </label>
              ))}
            </div>
            {ver('deliveryDays') && (
              <small className='text-danger d-block'>{ver('deliveryDays')}</small>
            )}
          </>
        )}
      </LogisticsSection>

      <LogisticsSection
        title='Entregas el mismo día'
        description='Configura dónde y hasta qué hora puedes realizar entregas el mismo día.'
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
              <ScopeTabsPicker
                id='mismo-dia-destino'
                label='Destinos disponibles'
                values={form.sameDayAreas}
                groups={grupos}
                error={ver('sameDayAreas')}
                onChange={(sameDayAreas) => set({ sameDayAreas })}
              />
            </div>
            <div className='logistics-times same-day-cutoff'>
              <div>
                <label className='form-label' htmlFor='hora-mismo-dia'>
                  Hora límite para entregas el mismo día
                </label>
                <select
                  id='hora-mismo-dia'
                  className='form-control'
                  value={form.sameDayCutoff}
                  onChange={(event) => set({ sameDayCutoff: event.target.value })}
                >
                  <option value=''>Selecciona una hora</option>
                  {horasLimite(form.sameDayCutoff).map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
                {ver('sameDayCutoff') && (
                  <small className='text-danger d-block'>{ver('sameDayCutoff')}</small>
                )}
              </div>
            </div>
            {form.sameDayCutoff && (
              <div className='alert alert-info same-day-note mb-0'>
                <Info size={18} />
                <div>
                  <strong>Entrega el mismo día</strong>
                  <p>
                    Las órdenes recibidas hasta las {formatHour(form.sameDayCutoff)} se entregan
                    el mismo día; después de esa hora se aplica el plazo estándar de entrega.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </LogisticsSection>
    </LogisticsBlockFrame>
  );
};

export default ScheduleScreen;
