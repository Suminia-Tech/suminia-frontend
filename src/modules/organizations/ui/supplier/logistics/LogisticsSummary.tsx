'use client';

import type { ReactNode } from 'react';

import { citiesOf } from '@/shared/lib/colombia';
import { formatPesos } from '@/shared/lib/shippingTerms';

import {
  WEEKDAYS,
  describeDays,
  groupSize,
  memberLabel,
  scopeLabel,
} from '../../../lib/logistics';
import type {
  CoverageForm,
  DaysValues,
  DeliveryTimesForm,
  RateValues,
  RatesForm,
  ScheduleForm,
} from '../../../lib/logistics';
import type { DestinationGroup, Scope } from '../../../model/logistics.types';
import type { SupplierWarehouse } from '../../../model/organization.types';

/* El resumen al pie de cada bloque: como queda la configuracion, en
   palabras, con lo que esta en pantalla aunque aun no se haya guardado. Lo
   que falta se dice como "Sin definir", para que se vea antes de guardar. */

const SIN_DEFINIR = <span className='logistics-recap-missing'>Sin definir</span>;

const Fila = ({ label, children }: { label: string; children: ReactNode }) => (
  <li>
    <span className='logistics-recap-label'>{label}</span>
    <div className='logistics-recap-value'>{children}</div>
  </li>
);

/* Destinos, grupos y dias: etiquetas en linea, una por elemento. */
const Etiquetas = ({ items, vacio }: { items: ReactNode[]; vacio: ReactNode }) =>
  items.length === 0 ? (
    <>{vacio}</>
  ) : (
    <ul className='logistics-recap-chips'>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );

/* Tarifas y tiempos especificos: el destino a la izquierda y la regla a la
   derecha, un renglon por regla. */
const Reglas = ({
  items,
  vacio,
}: {
  items: { scope: ReactNode; value: ReactNode }[];
  vacio: ReactNode;
}) =>
  items.length === 0 ? (
    <span className='font-light'>{vacio}</span>
  ) : (
    <ul className='logistics-recap-rules'>
      {items.map((item, i) => (
        <li key={i}>
          <span>{item.scope}</span>
          <span>{item.value}</span>
        </li>
      ))}
    </ul>
  );

const destinos = (n: number) => `${n} ${n === 1 ? 'destino' : 'destinos'}`;

/* "Ciudades principales · 6 destinos", "Antioquia (todo el departamento)". */
const ambito = (scope: Scope, groups: DestinationGroup[]): ReactNode => {
  const grupo = scope.groupId ? groups.find((g) => g.id === scope.groupId) : null;
  return grupo ? (
    <>
      {grupo.name} <span className='logistics-recap-count'>· {destinos(groupSize(grupo, citiesOf))}</span>
    </>
  ) : (
    scopeLabel(scope, groups)
  );
};

/* ===== Cobertura ===== */

export const CoverageSummary = ({
  form,
  warehouses,
}: {
  form: CoverageForm;
  warehouses: SupplierWarehouse[];
}) => {
  const bodega = warehouses.find((w) => w.id === form.originWarehouseId);
  const grupos = form.groups.filter((g) => g.name.trim() && g.members.length > 0);
  return (
    <ul className='logistics-recap'>
      <Fila label='Ciudad de origen'>
        {bodega
          ? `${bodega.name ? `${bodega.name}, ` : ''}${bodega.city}${bodega.department ? ` (${bodega.department})` : ''}`
          : SIN_DEFINIR}
      </Fila>
      <Fila label='Tipo de cobertura'>
        {form.coverageKind === 'NATIONAL'
          ? 'Cobertura nacional'
          : form.coverageKind === 'SPECIFIC'
            ? 'Destinos específicos'
            : SIN_DEFINIR}
      </Fila>
      {form.coverageKind === 'SPECIFIC' && (
        <Fila label='Destinos cubiertos'>
          <Etiquetas items={form.areas.map((a) => ambito(a, form.groups))} vacio={SIN_DEFINIR} />
        </Fila>
      )}
      <Fila label='Destinos excluidos'>
        <Etiquetas
          items={form.exclusions.map((p) => memberLabel({ department: p.department, city: p.city }))}
          vacio={<span className='font-light'>Ninguno</span>}
        />
      </Fila>
      <Fila label='Grupos de destinos'>
        <Etiquetas
          items={grupos.map((g) => ambito({ department: null, city: null, groupId: g.id }, grupos))}
          vacio={<span className='font-light'>Ninguno</span>}
        />
      </Fila>
    </ul>
  );
};

/* ===== Tarifas ===== */

const monto = (s: string) => (s.trim() && Number(s) > 0 ? formatPesos(Number(s)) : null);

/* "Gratuito desde $ 300.000 (sin IVA); por debajo, $ 15.000". */
const describeRate = (r: RateValues): ReactNode => {
  switch (r.shipping) {
    case 'FREE':
      return 'Siempre gratuito';
    case 'PAID':
      return monto(r.shippingCost) ? `Siempre con costo: ${monto(r.shippingCost)}` : SIN_DEFINIR;
    case 'FREE_FROM_AMOUNT':
      return monto(r.freeShippingFrom) && monto(r.shippingCost)
        ? `Gratuito desde ${monto(r.freeShippingFrom)} (sin IVA); por debajo, ${monto(r.shippingCost)}`
        : SIN_DEFINIR;
    default:
      return SIN_DEFINIR;
  }
};

export const RatesSummary = ({
  form,
  groups,
}: {
  form: RatesForm;
  groups: DestinationGroup[];
}) => (
  <ul className='logistics-recap'>
    <Fila label='Tarifa general'>{describeRate(form.general)}</Fila>
    <Fila label='Tarifas específicas'>
      <Reglas
        items={form.rules.map((r) => ({ scope: ambito(r.scope, groups), value: describeRate(r) }))}
        vacio='Ninguna. A todos los destinos cubiertos se aplica la tarifa general.'
      />
    </Fila>
  </ul>
);

/* ===== Tiempos ===== */

const describeTime = (d: DaysValues): ReactNode => {
  if (d.kind === 'SAME_DAY') return describeDays(0, 0);
  if (d.kind === 'NEXT_DAY') return describeDays(1, 1);
  if (d.kind === 'RANGE' && Number(d.daysMin) >= 1 && Number(d.daysMax) >= Number(d.daysMin)) {
    return describeDays(Number(d.daysMin), Number(d.daysMax));
  }
  return SIN_DEFINIR;
};

export const DeliveryTimesSummary = ({
  form,
  groups,
}: {
  form: DeliveryTimesForm;
  groups: DestinationGroup[];
}) => (
  <ul className='logistics-recap'>
    <Fila label='Tiempo general'>{describeTime(form.general)}</Fila>
    <Fila label='Tiempos específicos'>
      <Reglas
        items={form.rules.map((r) => ({ scope: ambito(r.scope, groups), value: describeTime(r) }))}
        vacio='Ninguno. A todos los destinos cubiertos se aplica el tiempo general.'
      />
    </Fila>
  </ul>
);

/* ===== Horarios ===== */

/* "08:30" -> "8:30 a. m.". */
const hora = (hhmm: string): ReactNode => {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return SIN_DEFINIR;
  const [h, m] = hhmm.split(':').map(Number);
  const sufijo = h < 12 ? 'a. m.' : 'p. m.';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${sufijo}`;
};

/* Lunes a viernes si son seguidos; si no, la lista de dias. */
const dias = (seleccion: number[]): ReactNode => {
  const orden = WEEKDAYS.filter((d) => seleccion.includes(d.value));
  if (orden.length === 0) return SIN_DEFINIR;
  if (orden.length === 7) return 'Todos los días';
  const indices = orden.map((d) => WEEKDAYS.indexOf(d));
  const seguidos = indices.every((v, i) => i === 0 || v === indices[i - 1] + 1);
  const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (seguidos && orden.length > 2) return `${mayus(orden[0].long)} a ${orden.at(-1)!.long}`;
  return <Etiquetas items={orden.map((d) => mayus(d.long))} vacio={SIN_DEFINIR} />;
};

export const ScheduleSummary = ({
  form,
  groups,
}: {
  form: ScheduleForm;
  groups: DestinationGroup[];
}) => (
  <ul className='logistics-recap'>
    <Fila label='Días de operación'>{dias(form.operatingDays)}</Fila>
    <Fila label='Horario de operación'>
      {form.openingTime && form.closingTime ? (
        <>
          {hora(form.openingTime)} a {hora(form.closingTime)}
        </>
      ) : (
        SIN_DEFINIR
      )}
    </Fila>
    <Fila label='Hora límite para procesar pedidos'>{hora(form.cutoffTime)}</Fila>
    <Fila label='Días festivos'>
      {form.dispatchOnHolidays ? 'Opera en días festivos' : 'No opera en días festivos'}
    </Fila>
    <Fila label='Entregas el mismo día'>
      {form.sameDayDelivery ? (
        <>
          <p className='logistics-recap-note'>Hora límite: {hora(form.sameDayCutoff)}</p>
          <Etiquetas items={form.sameDayAreas.map((a) => ambito(a, groups))} vacio={SIN_DEFINIR} />
        </>
      ) : (
        'No ofrece entregas el mismo día'
      )}
    </Fila>
  </ul>
);
