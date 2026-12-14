'use client';

import {
  describeDeliveryDays,
  describeLegacyShipping,
  describeZoneShipping,
  formatPesos,
  listaEnPalabras,
  zoneName,
} from '@/shared/lib/shippingTerms';

import { formatDeliveryTime } from '../../lib/deliveryTime';
import type { Organization } from '../../model/organization.types';

/* La cobertura y las condiciones de entrega, en filas de una data-list: una
   por zona, con su tiempo y su envio. Donde se leen y no se editan: Mi
   empresa sin permiso de edicion y la ficha que revisa Suminia.

   Un proveedor que aun no tiene zonas muestra lo que configuro antes: el
   tiempo y el envio generales, y las ciudades donde cambian. */

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export const CoverageSummary = ({ organization }: { organization: Organization }) => {
  const zonas = organization.zones ?? [];
  const excluidos = organization.coverageExclusions ?? [];

  if (zonas.length > 0) {
    const nacional = zonas.some((zone) => zone.department === null);
    return (
      <>
        <li>
          <span className='font-light'>Cobertura</span>
          <span>{nacional ? 'Todo el país' : 'Zonas específicas'}</span>
        </li>
        {zonas.map((zone) => (
          <li key={`${zone.department ?? ''}|${zone.city ?? ''}`}>
            <span className='font-light'>{zoneName(zone)}</span>
            <span>
              {describeDeliveryDays(zone.daysMin, zone.daysMax)} ·{' '}
              {mayuscula(describeZoneShipping(zone))}
            </span>
          </li>
        ))}
        {excluidos.length > 0 && (
          <li>
            <span className='font-light'>Municipios excluidos</span>
            <span>{listaEnPalabras(excluidos.map((place) => place.city))}</span>
          </li>
        )}
      </>
    );
  }

  return (
    <>
      <li>
        <span className='font-light'>Cobertura</span>
        <span>Sin definir</span>
      </li>
      <li>
        <span className='font-light'>Tiempo de entrega</span>
        <span>
          {formatDeliveryTime(organization.deliveryDaysMin, organization.deliveryDaysMax) ??
            'Sin definir'}
        </span>
      </li>
      {organization.deliveryTimes?.map((time) => (
        <li key={`entrega-${time.city}`}>
          <span className='font-light'>Entrega en {time.city}</span>
          <span>{formatDeliveryTime(time.daysMin, time.daysMax)}</span>
        </li>
      ))}
      {(organization.freeShippingFrom != null || organization.shippingCost != null) && (
        <li>
          <span className='font-light'>Envío</span>
          <span>{describeLegacyShipping(organization)}</span>
        </li>
      )}
      {organization.shippingCosts?.map((row) => (
        <li key={`envio-${row.city}`}>
          <span className='font-light'>Envío a {row.city}</span>
          <span>{formatPesos(row.cost)}</span>
        </li>
      ))}
    </>
  );
};

export default CoverageSummary;
