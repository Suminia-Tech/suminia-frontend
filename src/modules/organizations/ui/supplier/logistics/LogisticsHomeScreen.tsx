'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AlertCircle, Calendar, CheckCircle, ChevronRight, Clock, MapPin, Truck } from 'react-feather';
import type { Icon } from 'react-feather';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDay, todayInColombia } from '@/shared/lib/dates';
import { formatPesos } from '@/shared/lib/shippingTerms';
import { CitySelect, DepartmentSelect, MoneyInput, PageHeader, PageSkeleton, Panel } from '@/shared/ui';

import { useSimulateLogisticsMutation } from '../../../api/logisticsApi';
import { useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_BLOCKS,
  blockPath,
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
import { useLogisticsDrafts } from './LogisticsDraftsProvider';

const ICONO: Record<LogisticsBlock, Icon> = {
  coverage: MapPin,
  rates: Truck,
  deliveryTimes: Clock,
  schedule: Calendar,
};

const MODALIDAD = {
  FREE: 'Gratuito',
  PAID: 'Con costo',
  FREE_FROM_AMOUNT: 'Gratuito a partir de un monto mínimo',
} as const;

/* La prueba de las condiciones: a que destino, por cuanto y cuando llega el
   pedido. No publica nada; usa los borradores validos en lugar de lo
   guardado, para probar un cambio antes de guardarlo. */
const LogisticsSimulator = ({ organizationId }: { organizationId: string }) => {
  const { drafts } = useLogisticsDrafts();
  const [simulate, { isLoading }] = useSimulateLogisticsMutation();
  const [departamento, setDepartamento] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [subtotal, setSubtotal] = useState('');
  const [fecha, setFecha] = useState(todayInColombia);
  const [hora, setHora] = useState('10:00');
  const [resultado, setResultado] = useState<LogisticsSimulation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const grupos = drafts.coverage?.groups;
  /* Un borrador incompleto no se puede probar: se usa lo guardado y se
     dice. */
  const usados: string[] = [];
  const omitidos: string[] = [];
  const bloques: Pick<SimulateLogisticsRequest, LogisticsBlock> = {};
  const probar = <K extends LogisticsBlock>(
    block: K,
    valido: boolean,
    request: () => NonNullable<SimulateLogisticsRequest[K]>,
  ) => {
    if (!drafts[block]) return;
    const nombre = LOGISTICS_BLOCKS.find((b) => b.id === block)!.title;
    if (valido) {
      bloques[block] = request();
      usados.push(nombre);
    } else omitidos.push(nombre);
  };
  if (drafts.coverage) {
    const e = coverageErrors(drafts.coverage);
    probar('coverage', !e.form && Object.keys(e.groups).length === 0, () =>
      toCoverageRequest(drafts.coverage!),
    );
  }
  if (drafts.rates) {
    const e = ratesErrors(drafts.rates, grupos ?? []);
    probar('rates', !e.general && Object.keys(e.rules).length === 0, () =>
      toRatesRequest(drafts.rates!),
    );
  }
  if (drafts.deliveryTimes) {
    const e = deliveryTimesErrors(drafts.deliveryTimes, grupos ?? []);
    probar('deliveryTimes', !e.general && Object.keys(e.rules).length === 0, () =>
      toDeliveryTimesRequest(drafts.deliveryTimes!),
    );
  }
  if (drafts.schedule) {
    probar('schedule', Object.keys(scheduleErrors(drafts.schedule)).length === 0, () =>
      toScheduleRequest(drafts.schedule!),
    );
  }

  const completo = Boolean(ciudad && departamento && subtotal !== '' && fecha && hora);

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    if (!completo) return;
    setError(null);
    try {
      const respuesta = await simulate({
        id: organizationId,
        data: {
          ...bloques,
          department: departamento,
          city: ciudad,
          subtotal: Number(subtotal),
          receivedAt: `${fecha}T${hora}`,
        },
      }).unwrap();
      setResultado(respuesta.data);
    } catch (err) {
      setResultado(null);
      setError(extractErrorMessage(err, 'No fue posible realizar la simulación.'));
    }
  };

  return (
    <Panel
      title='Simulador de condiciones'
      description='Opcional. Comprueba la tarifa y la fecha estimada de entrega de un pedido. No modifica ni publica tus condiciones.'
    >
      <form onSubmit={enviar} noValidate>
        <div className='form-grid'>
          <div>
            <label className='form-label' htmlFor='sim-departamento'>
              Departamento de destino
            </label>
            <DepartmentSelect
              id='sim-departamento'
              value={departamento}
              onChange={(value) => {
                setDepartamento(value);
                setCiudad('');
              }}
            />
          </div>
          <div>
            <label className='form-label' htmlFor='sim-ciudad'>
              Municipio de destino
            </label>
            <CitySelect id='sim-ciudad' department={departamento} value={ciudad} onChange={setCiudad} />
          </div>
          <div>
            <label className='form-label' htmlFor='sim-subtotal'>
              Subtotal a precio de proveedor (COP, sin IVA)
            </label>
            <MoneyInput id='sim-subtotal' placeholder='1400000' value={subtotal} onChange={setSubtotal} />
          </div>
          <div className='logistics-days-range'>
            <div>
              <label className='form-label' htmlFor='sim-fecha'>
                Fecha del pedido
              </label>
              <input
                id='sim-fecha'
                type='date'
                className='form-control'
                value={fecha}
                onChange={(event) => setFecha(event.target.value)}
              />
            </div>
            <div>
              <label className='form-label' htmlFor='sim-hora'>
                Hora
              </label>
              <input
                id='sim-hora'
                type='time'
                className='form-control'
                value={hora}
                onChange={(event) => setHora(event.target.value)}
              />
            </div>
          </div>
        </div>

        {usados.length > 0 && (
          <p className='font-light mt-3 mb-0'>
            La simulación usa tus cambios sin guardar en: {usados.join(', ')}.
          </p>
        )}
        {omitidos.length > 0 && (
          <p className='font-light mt-1 mb-0'>
            Los cambios sin guardar de {omitidos.join(', ')} están incompletos; se usan las
            condiciones guardadas.
          </p>
        )}

        <div className='form-actions'>
          <button type='submit' className='btn btn-outline-secondary' disabled={!completo || isLoading}>
            {isLoading ? 'Simulando...' : 'Simular'}
          </button>
        </div>
      </form>

      {error && <div className='alert alert-danger mt-3'>{error}</div>}
      {resultado && <SimulationResult result={resultado} />}
    </Panel>
  );
};

const SimulationResult = ({ result }: { result: LogisticsSimulation }) => {
  if (!result.available) {
    return (
      <div className='alert alert-secondary mt-3' role='status'>
        No hay entrega a este destino. {result.reason}
      </div>
    );
  }
  const gratis = result.shippingCost === 0 || result.shipping === 'FREE';
  const e = result.estimate;
  return (
    <ul className='data-list mt-3' role='status'>
      <li>
        <span className='font-light'>Envío</span>
        <span>
          {gratis ? 'Gratuito' : formatPesos(result.shippingCost ?? 0)}
          {result.shipping && (
            <small className='font-light d-block'>
              {MODALIDAD[result.shipping]}
              {result.rateScope ? ` · Tarifa de ${result.rateScope}` : ' · Tarifa general'}
            </small>
          )}
        </span>
      </li>
      {result.missingForFreeShipping != null && result.missingForFreeShipping > 0 && (
        <li>
          <span className='font-light'>Para envío gratuito</span>
          <span>
            Faltan {formatPesos(result.missingForFreeShipping)} (desde{' '}
            {formatPesos(result.freeShippingFrom ?? 0)})
          </span>
        </li>
      )}
      {e && (
        <>
          <li>
            <span className='font-light'>Procesamiento del pedido</span>
            <span>{formatDay(e.processingDate)}</span>
          </li>
          <li>
            <span className='font-light'>Entrega estimada</span>
            <span>
              {e.from === e.to
                ? formatDay(e.from)
                : `Entre el ${formatDay(e.from)} y el ${formatDay(e.to)}`}
              <small className='font-light d-block'>
                {e.sameDay ? 'Entrega el mismo día' : describeDays(e.daysMin, e.daysMax)}
                {result.deliveryScope ? ` · Tiempo de ${result.deliveryScope}` : ' · Tiempo general'}
              </small>
            </span>
          </li>
        </>
      )}
    </ul>
  );
};

export const LogisticsHomeScreen = () => {
  const { organizationId, logistics, isLoading, isError, error } = useSupplierLogistics();
  const { drafts } = useLogisticsDrafts();

  if (isLoading) return <PageSkeleton variant='form' />;

  return (
    <>
      <PageHeader
        title='Condiciones logísticas'
        description='Configura la cobertura, las tarifas y los tiempos de entrega de tu empresa.'
      />

      {isError ? (
        <div className='alert alert-danger'>
          {extractErrorMessage(error, 'No fue posible cargar las condiciones logísticas.')}
        </div>
      ) : (
        <>
          {!logistics?.configured && (
            <div className='alert alert-secondary'>
              Completa los cuatro bloques para que tus productos se puedan comprar en Suminia.
            </div>
          )}
          <ul className='registration-steps logistics-blocks'>
            {LOGISTICS_BLOCKS.map((block) => {
              const Icono = ICONO[block.id];
              const completo = Boolean(logistics?.status[block.id]);
              const borrador = Boolean(drafts[block.id]);
              return (
                <li key={block.id}>
                  <Link href={blockPath(block.id)} className={completo ? 'is-done' : undefined}>
                    <span className='logistics-block-icon' aria-hidden='true'>
                      <Icono size={20} />
                    </span>
                    <span className='registration-step-text'>
                      <strong>{block.title}</strong>
                      <small className='font-light'>{block.description}</small>
                    </span>
                    <span className='registration-step-state'>
                      {borrador ? (
                        'Cambios sin guardar'
                      ) : (
                        <>
                          {completo ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                          {completo ? 'Configurado' : 'Pendiente'}
                        </>
                      )}
                    </span>
                    <ChevronRight size={16} className='registration-step-go' />
                  </Link>
                </li>
              );
            })}
          </ul>

          {organizationId && <LogisticsSimulator organizationId={organizationId} />}
        </>
      )}
    </>
  );
};

export default LogisticsHomeScreen;
