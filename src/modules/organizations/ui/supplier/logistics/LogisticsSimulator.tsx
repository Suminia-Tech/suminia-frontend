'use client';

import { useEffect, useMemo, useState } from 'react';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDay } from '@/shared/lib/dates';
import { formatPesos } from '@/shared/lib/shippingTerms';
import { CitySelect, DepartmentSelect, MoneyInput, Panel } from '@/shared/ui';

import {
  useSaveCoverageMutation,
  useSaveDeliveryTimesMutation,
  useSaveScheduleMutation,
  useSaveShippingRatesMutation,
  useSimulateLogisticsMutation,
} from '../../../api/logisticsApi';
import {
  LOGISTICS_BLOCKS,
  coverageErrors,
  deliveryTimesErrors,
  describeDays,
  ratesErrors,
  scheduleErrors,
  toCoverageRequest,
  toDeliveryTimesRequest,
  toRatesRequest,
  toScheduleRequest,
} from '../../../lib/logistics';
import type {
  LogisticsBlock,
  LogisticsSimulation,
  SimulateLogisticsRequest,
} from '../../../model/logistics.types';
import { useLogisticsDrafts, type LogisticsDrafts } from './LogisticsDraftsProvider';

/* El simulador logistico: una orden de compra de prueba con lo que se esta
   editando, debajo de cada pantalla. Calcula solo al cambiar un dato o un
   borrador, y no publica nada. Al pie, guardar todos los borradores de una
   vez. */

const nombreDe = (block: LogisticsBlock) => LOGISTICS_BLOCKS.find((b) => b.id === block)!.title;

/* Si el borrador de un bloque esta completo. Uno incompleto no se prueba ni
   se guarda. */
const borradorValido = (drafts: LogisticsDrafts, block: LogisticsBlock, hasWarehouses = false) => {
  const grupos = drafts.coverage?.groups ?? [];
  switch (block) {
    case 'coverage': {
      const e = coverageErrors(drafts.coverage!, hasWarehouses);
      return !e.origin && !e.form && Object.keys(e.groups).length === 0;
    }
    case 'rates': {
      const e = ratesErrors(drafts.rates!, grupos);
      return !e.general && Object.keys(e.rules).length === 0;
    }
    case 'deliveryTimes': {
      const e = deliveryTimesErrors(drafts.deliveryTimes!, grupos);
      return !e.general && Object.keys(e.rules).length === 0;
    }
    case 'schedule':
      return Object.keys(scheduleErrors(drafts.schedule!)).length === 0;
  }
};

const ORDEN: LogisticsBlock[] = ['coverage', 'rates', 'deliveryTimes', 'schedule'];

/* Los bloques en edicion, como los recibe el backend. */
const peticionDe = (drafts: LogisticsDrafts, block: LogisticsBlock) => {
  switch (block) {
    case 'coverage':
      return toCoverageRequest(drafts.coverage!);
    case 'rates':
      return toRatesRequest(drafts.rates!);
    case 'deliveryTimes':
      return toDeliveryTimesRequest(drafts.deliveryTimes!);
    case 'schedule':
      return toScheduleRequest(drafts.schedule!);
  }
};

const SimulationResult = ({
  result,
  receivedDate,
}: {
  result: LogisticsSimulation;
  receivedDate: string;
}) => {
  if (!result.available) {
    const sinCobertura = !result.reason?.startsWith('Falta configurar');
    return (
      <div className='alert alert-info mt-3' role='status'>
        {sinCobertura
          ? 'Destino sin cobertura. No se permite comprar con este despacho.'
          : result.reason}
      </div>
    );
  }
  const gratis = result.shippingCost === 0;
  const e = result.estimate;
  return (
    <div className='logistics-summary' role='status'>
      <div className='logistics-summary-box'>
        <small className='font-light'>Costo de envío</small>
        <strong>{gratis ? 'Gratuito' : formatPesos(result.shippingCost ?? 0)}</strong>
        <small className='font-light'>
          {result.shipping === 'FREE_FROM_AMOUNT'
            ? gratis
              ? 'Monto mínimo alcanzado'
              : `Faltan ${formatPesos(result.missingForFreeShipping ?? 0)} para gratuidad`
            : 'Tarifa aplicable'}
        </small>
      </div>
      <div className='logistics-summary-box'>
        <small className='font-light'>Tiempo estimado de entrega</small>
        <strong>{e ? (e.sameDay ? 'Mismo día' : describeDays(e.daysMin, e.daysMax)) : '—'}</strong>
        {e && (
          <small className='font-light'>
            {e.sameDay
              ? 'Dentro del horario de recepción.'
              : e.processingDate === receivedDate
                ? 'Procesamiento durante el día operativo.'
                : 'Procesamiento en el próximo día operativo.'}{' '}
            {e.from === e.to
              ? `Entrega estimada: ${formatDay(e.from)}.`
              : `Entrega estimada: entre el ${formatDay(e.from)} y el ${formatDay(e.to)}.`}
          </small>
        )}
      </div>
    </div>
  );
};

interface LogisticsSimulatorProps {
  organizationId: string;
  canEdit: boolean;
  hasWarehouses: boolean;
}

export const LogisticsSimulator = ({
  organizationId,
  canEdit,
  hasWarehouses,
}: LogisticsSimulatorProps) => {
  const { drafts, setDraft, simulation, setSimulation } = useLogisticsDrafts();
  const [simulate, { data, error, isLoading }] = useSimulateLogisticsMutation({
    fixedCacheKey: 'logistics-simulation',
  });
  const [saveCoverage] = useSaveCoverageMutation();
  const [saveRates] = useSaveShippingRatesMutation();
  const [saveDeliveryTimes] = useSaveDeliveryTimesMutation();
  const [saveSchedule] = useSaveScheduleMutation();
  const [guardando, setGuardando] = useState(false);
  const [estado, setEstado] = useState<string | null>(null);

  const pendientes = ORDEN.filter((b) => drafts[b]);

  /* Lo que se prueba: los borradores completos en lugar de lo guardado. */
  const peticion = useMemo(() => {
    const { department, city, subtotal, receivedAt } = simulation;
    if (!department || !city || subtotal === '' || !receivedAt) return null;
    const bloques: Partial<SimulateLogisticsRequest> = {};
    for (const b of ORDEN) {
      if (drafts[b] && borradorValido(drafts, b)) {
        Object.assign(bloques, { [b]: peticionDe(drafts, b) });
      }
    }
    return JSON.stringify({ ...bloques, department, city, subtotal: Number(subtotal), receivedAt });
  }, [drafts, simulation]);

  /* Al cambiar un dato se espera un momento: escribir el monto no dispara
     una consulta por cada tecla. */
  useEffect(() => {
    if (!peticion) return;
    const t = window.setTimeout(() => {
      void simulate({ id: organizationId, data: JSON.parse(peticion) as SimulateLogisticsRequest });
    }, 400);
    return () => window.clearTimeout(t);
  }, [peticion, organizationId, simulate]);

  const guardarTodo = async () => {
    setEstado(null);
    const incompleto = pendientes.find((b) => !borradorValido(drafts, b, hasWarehouses));
    if (incompleto) {
      setEstado(`Revisa ${nombreDe(incompleto)}: hay datos incompletos.`);
      return;
    }
    setGuardando(true);
    try {
      for (const b of pendientes) {
        const id = organizationId;
        if (b === 'coverage') await saveCoverage({ id, data: toCoverageRequest(drafts.coverage!) }).unwrap();
        if (b === 'rates') await saveRates({ id, data: toRatesRequest(drafts.rates!) }).unwrap();
        if (b === 'deliveryTimes') {
          await saveDeliveryTimes({ id, data: toDeliveryTimesRequest(drafts.deliveryTimes!) }).unwrap();
        }
        if (b === 'schedule') await saveSchedule({ id, data: toScheduleRequest(drafts.schedule!) }).unwrap();
        setDraft(b, undefined);
      }
      setEstado('Configuración guardada.');
    } catch (err) {
      setEstado(extractErrorMessage(err, 'No fue posible guardar la configuración.'));
    } finally {
      setGuardando(false);
    }
  };

  const set = (patch: Partial<typeof simulation>) => setSimulation({ ...simulation, ...patch });
  const linea =
    estado ?? (pendientes.length ? `Cambios sin guardar en: ${pendientes.map(nombreDe).join(', ')}.` : null);

  return (
    <Panel
      title='Simulador logístico'
      description='Simula una orden de compra para verificar la cobertura, el costo de envío y la fecha estimada de entrega.'
    >
      <div className='form-grid'>
        <div>
          <label className='form-label' htmlFor='sim-departamento'>
            Departamento de entrega
          </label>
          <DepartmentSelect
            id='sim-departamento'
            value={simulation.department}
            onChange={(department) => set({ department, city: '' })}
          />
        </div>
        <div>
          <label className='form-label' htmlFor='sim-ciudad'>
            Municipio de entrega
          </label>
          <CitySelect
            id='sim-ciudad'
            department={simulation.department}
            value={simulation.city}
            onChange={(city) => set({ city })}
          />
        </div>
        <div>
          <label className='form-label' htmlFor='sim-subtotal'>
            Subtotal de la orden de compra (sin IVA)
          </label>
          <MoneyInput
            id='sim-subtotal'
            value={simulation.subtotal}
            onChange={(subtotal) => set({ subtotal })}
          />
        </div>
        <div>
          <label className='form-label' htmlFor='sim-fecha'>
            Fecha y hora de recepción de la orden de compra
          </label>
          <input
            id='sim-fecha'
            type='datetime-local'
            className='form-control'
            value={simulation.receivedAt}
            onChange={(event) => set({ receivedAt: event.target.value })}
          />
        </div>
      </div>

      {!peticion ? (
        <p className='font-light mt-3 mb-0'>Elige el municipio de entrega e ingresa el subtotal de la orden de compra.</p>
      ) : error ? (
        <p className='text-danger mt-3 mb-0'>
          {extractErrorMessage(error, 'Revisa el subtotal o las reglas superpuestas.')}
        </p>
      ) : data?.data ? (
        <SimulationResult result={data.data} receivedDate={simulation.receivedAt.slice(0, 10)} />
      ) : isLoading ? (
        <p className='font-light mt-3 mb-0'>Calculando...</p>
      ) : null}

      <div className='logistics-footer'>
        <span role='status' className={`logistics-status${estado === 'Configuración guardada.' ? ' is-saved' : ''}`}>
          {linea}
        </span>
        <div className='logistics-footer-actions'>
          {canEdit && (
            <button
              type='button'
              className='btn btn-primary'
              disabled={guardando || pendientes.length === 0}
              onClick={guardarTodo}
            >
              {guardando ? 'Guardando...' : 'Guardar configuración'}
            </button>
          )}
        </div>
      </div>
    </Panel>
  );
};

export default LogisticsSimulator;
