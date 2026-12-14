import type { ZoneTerms } from '@/shared/lib/shippingTerms';

import { deliveryError, emptyDelivery, toDeliveryDays, toDeliveryValues, type DeliveryValues } from './deliveryTime';
import type { Organization, Place, SupplierZone, ZoneShipping } from '../model/organization.types';

/* La cobertura del proveedor mientras la edita. Se empieza por decidir si
   despacha a todo el pais o solo a unas zonas; despues, cada zona lleva su
   tiempo de entrega y su envio. Con cobertura nacional, la primera zona es la
   del pais —sus condiciones son las generales— y las demas son los
   departamentos o municipios donde cambian. */

export type CoverageKind = '' | 'national' | 'zones';

export interface ZoneValues {
  /** Vacio en la zona del pais. */
  department: string;
  /** Vacio: todo el departamento. */
  city: string;
  delivery: DeliveryValues;
  shipping: ZoneShipping | '';
  freeShippingFrom: string;
  shippingCost: string;
}

export interface CoverageFormValues {
  coverage: CoverageKind;
  zones: ZoneValues[];
  coverageExclusions: Place[];
}

export const ZONE_SHIPPING_OPTIONS: { value: ZoneShipping; label: string }[] = [
  { value: 'FREE', label: 'Gratuito' },
  { value: 'FREE_FROM_AMOUNT', label: 'Gratuito desde un monto' },
  { value: 'PAID', label: 'Con costo' },
];

/* Hasta cuantas zonas se aceptan, como en el backend. */
export const MAX_ZONES = 300;

export const emptyZone = (): ZoneValues => ({
  department: '',
  city: '',
  delivery: emptyDelivery(),
  shipping: '',
  freeShippingFrom: '',
  shippingCost: '',
});

const texto = (valor: number | null | undefined) => (valor == null ? '' : String(valor));

const fromZone = (zone: SupplierZone): ZoneValues => ({
  department: zone.department ?? '',
  city: zone.city ?? '',
  delivery: toDeliveryValues(zone.daysMin, zone.daysMax),
  shipping: zone.shipping,
  freeShippingFrom: texto(zone.freeShippingFrom),
  shippingCost: texto(zone.shippingCost),
});

/* Lo guardado, en valores del formulario. Un proveedor que aun no tiene zonas
   pero si configuro el envio como antes —un tiempo y un envio generales, y
   excepciones por ciudad— lo ve convertido en zonas: la del pais con lo
   general y una por cada ciudad que tenia distinta. Al guardar queda en el
   modelo nuevo sin volver a escribir nada. */
export const toCoverageValues = (organization: Organization): CoverageFormValues => {
  const exclusions = organization.coverageExclusions ?? [];
  if (organization.zones?.length) {
    const nacional = organization.zones.some((zone) => zone.department === null);
    return {
      coverage: nacional ? 'national' : 'zones',
      zones: organization.zones.map(fromZone),
      coverageExclusions: exclusions,
    };
  }

  const gratis = organization.freeShippingFrom ?? null;
  const costo = organization.shippingCost ?? null;
  const tiempo = toDeliveryValues(organization.deliveryDaysMin, organization.deliveryDaysMax);
  const configurado = tiempo.kind !== '' || gratis !== null || costo !== null;
  if (!configurado) return { coverage: '', zones: [], coverageExclusions: exclusions };

  const envioGeneral: Pick<ZoneValues, 'shipping' | 'freeShippingFrom' | 'shippingCost'> =
    gratis !== null && costo
      ? { shipping: 'FREE_FROM_AMOUNT', freeShippingFrom: String(gratis), shippingCost: String(costo) }
      : costo
        ? { shipping: 'PAID', freeShippingFrom: '', shippingCost: String(costo) }
        : { shipping: 'FREE', freeShippingFrom: '', shippingCost: '' };
  const nacional: ZoneValues = { ...emptyZone(), delivery: tiempo, ...envioGeneral };

  /* Las ciudades que tenian un tiempo o un costo propio. Lo que no tenian
     distinto lo toman de la zona del pais. */
  const ciudades = new Map<string, ZoneValues>();
  const zonaDe = (city: string, department: string | null) => {
    const key = `${department ?? ''}|${city}`;
    const zona = ciudades.get(key) ?? { ...nacional, department: department ?? '', city };
    ciudades.set(key, zona);
    return zona;
  };
  for (const time of organization.deliveryTimes ?? []) {
    if (!time.department) continue;
    zonaDe(time.city, time.department).delivery = toDeliveryValues(time.daysMin, time.daysMax);
  }
  for (const row of organization.shippingCosts ?? []) {
    if (!row.department) continue;
    const zona = zonaDe(row.city, row.department);
    zona.shipping = envioGeneral.shipping === 'FREE_FROM_AMOUNT' ? 'FREE_FROM_AMOUNT' : 'PAID';
    zona.shippingCost = String(row.cost);
  }
  return {
    coverage: 'national',
    zones: [nacional, ...ciudades.values()],
    coverageExclusions: exclusions,
  };
};

const pesos = (valor: string) => (valor.trim() === '' ? null : Number(valor));

/* Al contrato del backend. Lo que una forma de envio no usa viaja nulo. */
export const toZoneRows = (zones: ZoneValues[]): SupplierZone[] =>
  zones
    .filter((zone) => zone.shipping !== '')
    .map((zone) => {
      const { min, max } = toDeliveryDays(zone.delivery);
      return {
        department: zone.department || null,
        city: zone.department ? zone.city || null : null,
        daysMin: min ?? 0,
        daysMax: max ?? 0,
        shipping: zone.shipping as ZoneShipping,
        freeShippingFrom: zone.shipping === 'FREE_FROM_AMOUNT' ? pesos(zone.freeShippingFrom) : null,
        shippingCost: zone.shipping === 'FREE' ? null : pesos(zone.shippingCost),
      };
    });

/* Para la vista previa: las zonas ya completas, como las vera el comprador. */
export const toZoneTerms = (zones: ZoneValues[]): ZoneTerms[] =>
  zones
    .filter((zone) => zone.shipping !== '' && zone.delivery.kind !== '' && !deliveryError(zone.delivery))
    .map((zone) => toZoneRows([zone])[0]);

/* Lo que falta o sobra en cada zona, por indice. Una zona a medio llenar no
   se puede guardar: el comprador veria un envio o un tiempo que no existe. */
export const zoneErrors = (coverage: CoverageKind, zones: ZoneValues[]): Record<number, string> => {
  const errores: Record<number, string> = {};
  const vistas = new Set<string>();
  const positivo = (valor: string) => valor.trim() !== '' && Number(valor) > 0;
  const pesosValidos = (valor: string) => valor.trim() !== '' && Number(valor) >= 0;
  zones.forEach((zone, index) => {
    const nacional = coverage === 'national' && index === 0;
    const key = `${zone.department}|${zone.city}`;
    let error: string | null = null;
    if (!nacional && !zone.department) {
      error = 'Selecciona el departamento.';
    } else if (vistas.has(key)) {
      error = `${zone.city || zone.department} ya está en la lista.`;
    } else if (zone.delivery.kind === '') {
      error = 'Indica el tiempo de entrega.';
    } else if (deliveryError(zone.delivery)) {
      error = deliveryError(zone.delivery);
    } else if (zone.shipping === '') {
      error = 'Indica el costo de envío.';
    } else if (zone.shipping === 'FREE_FROM_AMOUNT' && !positivo(zone.freeShippingFrom)) {
      error = 'Indica el monto mínimo para envío gratuito.';
    } else if (zone.shipping !== 'FREE' && !pesosValidos(zone.shippingCost)) {
      error =
        zone.shipping === 'FREE_FROM_AMOUNT'
          ? 'Indica la tarifa cuando no se alcanza el monto.'
          : 'Indica la tarifa de envío.';
    }
    vistas.add(key);
    if (error) errores[index] = error;
  });
  return errores;
};

/* Los departamentos donde tiene sentido excluir municipios: los que se
   cubren enteros. Con cobertura nacional, todos. */
export const exclusionDepartments = (
  coverage: CoverageKind,
  zones: ZoneValues[],
): string[] | null =>
  coverage === 'national'
    ? null
    : [...new Set(zones.filter((zone) => zone.department && !zone.city).map((zone) => zone.department))];
