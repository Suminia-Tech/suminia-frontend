'use client';

import type { ReactNode } from 'react';

import { citiesOf } from '@/shared/lib/colombia';

import {
  WEEKDAYS,
  effectiveCoverage,
  formatHour,
  groupSize,
  hoursOfDay,
  operatingDaysInOrder,
  memberLabel,
  scopeLabel,
} from '../../../lib/logistics';
import type {
  CoverageForm,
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
  const efectiva = effectiveCoverage(form);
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
      {/* Los grupos no van aqui: ya aparecen como destinos cubiertos, y
          repetirlos confundia. Lo que cierra el resumen es el total. */}
      <Fila label='Cobertura efectiva'>
        {efectiva === null ? (
          SIN_DEFINIR
        ) : (
          <strong className='logistics-recap-total'>
            {efectiva.toLocaleString('es-CO')} {efectiva === 1 ? 'municipio' : 'municipios'}
          </strong>
        )}
      </Fila>
    </ul>
  );
};

/* ===== Horarios ===== */

const hora = (hhmm: string): ReactNode => formatHour(hhmm) || SIN_DEFINIR;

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
    {form.differentHours && (
      <Fila label='Horarios por día'>
        <ul className='logistics-recap-days'>
          {operatingDaysInOrder(form)
            .map((d) => ({ d, h: hoursOfDay(form, d.value) }))
            .filter(
              ({ h }) =>
                h.openingTime !== form.openingTime ||
                h.closingTime !== form.closingTime ||
                h.cutoffTime !== form.cutoffTime,
            )
            .map(({ d, h }) => (
              <li key={d.value}>
                <span className='text-capitalize'>{d.long}</span>: {hora(h.openingTime)} a{' '}
                {hora(h.closingTime)}, límite {hora(h.cutoffTime)}
              </li>
            ))}
        </ul>
      </Fila>
    )}
    <Fila label='Días festivos'>
      {form.dispatchOnHolidays
        ? 'Procesa órdenes de compra en días festivos'
        : 'No procesa órdenes de compra en días festivos'}
    </Fila>
    <Fila label='Días de entrega'>
      {form.deliversOnOperatingDays ? 'Los mismos días de operación' : dias(form.deliveryDays)}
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
