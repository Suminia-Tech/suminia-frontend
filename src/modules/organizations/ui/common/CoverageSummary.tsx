'use client';

import {
  describeZoneShipping,
  listaEnPalabras,
} from '@/shared/lib/shippingTerms';

import { describeDays, scopeLabel, WEEKDAYS } from '../../lib/logistics';
import type { Logistics, Scope } from '../../model/logistics.types';
import type { Organization } from '../../model/organization.types';

/* Las condiciones logisticas del proveedor en filas de una data-list, donde
   se leen y no se editan: la ficha que revisa Suminia. Primero lo general y
   debajo las reglas por destino, en el orden de prioridad con que se
   aplican. */

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
const esGeneral = (s: Scope) => !s.department && !s.city && !s.groupId;
const prioridad = (s: Scope) => (s.city ? 0 : s.groupId ? 1 : 2);

const dias = (l: Logistics) => {
  const s = l.schedule;
  if (!s) return null;
  const nombres = WEEKDAYS.filter((d) => s.operatingDays.includes(d.value)).map((d) => d.short);
  return `${nombres.join(', ')} · ${s.openingTime} a ${s.closingTime} · hora límite ${s.cutoffTime}`;
};

export const CoverageSummary = ({ organization }: { organization: Organization }) => {
  const l = organization.logistics;
  if (!l) {
    return (
      <li>
        <span className='font-light'>Condiciones logísticas</span>
        <span>Sin definir</span>
      </li>
    );
  }

  const nombre = (s: Scope) => scopeLabel(s, l.groups);
  const tarifaGeneral = l.rates.find((r) => esGeneral(r));
  const plazoGeneral = l.deliveryRules.find((r) => esGeneral(r));
  const tarifas = l.rates.filter((r) => !esGeneral(r)).sort((a, b) => prioridad(a) - prioridad(b));
  const plazos = l.deliveryRules
    .filter((r) => !esGeneral(r))
    .sort((a, b) => prioridad(a) - prioridad(b));
  const horario = dias(l);

  return (
    <>
      <li>
        <span className='font-light'>Cobertura</span>
        <span>
          {l.coverageKind === 'NATIONAL'
            ? 'Todo el país'
            : l.coverageKind === 'SPECIFIC'
              ? listaEnPalabras(l.coverageAreas.map(nombre))
              : 'Sin definir'}
        </span>
      </li>
      {l.exclusions.length > 0 && (
        <li>
          <span className='font-light'>Destinos excluidos</span>
          <span>
            {listaEnPalabras(
              l.exclusions.map((p) => p.city || `${p.department} (todo el departamento)`),
            )}
          </span>
        </li>
      )}
      <li>
        <span className='font-light'>Tarifa general</span>
        <span>{tarifaGeneral ? mayuscula(describeZoneShipping(tarifaGeneral)) : 'Sin definir'}</span>
      </li>
      {tarifas.map((r) => (
        <li key={`tarifa-${nombre(r)}`}>
          <span className='font-light'>Tarifa en {nombre(r)}</span>
          <span>{mayuscula(describeZoneShipping(r))}</span>
        </li>
      ))}
      <li>
        <span className='font-light'>Tiempo de entrega general</span>
        <span>
          {plazoGeneral ? describeDays(plazoGeneral.daysMin, plazoGeneral.daysMax) : 'Sin definir'}
        </span>
      </li>
      {plazos.map((r) => (
        <li key={`plazo-${nombre(r)}`}>
          <span className='font-light'>Tiempo en {nombre(r)}</span>
          <span>{describeDays(r.daysMin, r.daysMax)}</span>
        </li>
      ))}
      <li>
        <span className='font-light'>Días y horario</span>
        <span>{horario ?? 'Sin definir'}</span>
      </li>
      {l.schedule && (
        <>
          <li>
            <span className='font-light'>Despachos en festivos</span>
            <span>{l.schedule.dispatchOnHolidays ? 'Sí' : 'No'}</span>
          </li>
          <li>
            <span className='font-light'>Entrega el mismo día</span>
            <span>
              {l.schedule.sameDayDelivery
                ? `${listaEnPalabras(l.schedule.sameDayAreas.map(nombre))}, pedidos hasta las ${l.schedule.sameDayCutoff}`
                : 'No'}
            </span>
          </li>
        </>
      )}
    </>
  );
};

export default CoverageSummary;
