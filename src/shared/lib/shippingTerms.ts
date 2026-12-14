/* La cobertura y las condiciones de entrega de un proveedor, en las palabras
   que lee el comprador. Lo usan la ficha del producto, las vistas de la
   empresa y la vista previa del formulario donde el proveedor las configura:
   el proveedor ve exactamente lo que vera el comprador.

   Las condiciones van por zona —todo el pais, un departamento o un
   municipio—, cada una con su tiempo de entrega y su envio. */

export type ZoneShippingCode = 'FREE' | 'FREE_FROM_AMOUNT' | 'PAID';

export interface ZoneTerms {
  /** Nulo: todo el pais. */
  department: string | null;
  /** Nulo: todo el departamento. */
  city: string | null;
  daysMin: number;
  daysMax: number;
  shipping: ZoneShippingCode;
  freeShippingFrom: number | null;
  shippingCost: number | null;
}

export interface PlaceRef {
  department: string;
  city: string;
}

export const formatPesos = (valor: number, moneda = 'COP') =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(valor);

/* "Medellín, Envigado y Bello". */
export const listaEnPalabras = (items: string[]): string =>
  items.length > 1 ? `${items.slice(0, -1).join(', ')} y ${items.at(-1)}` : (items[0] ?? '');

export const zoneName = (zone: Pick<ZoneTerms, 'department' | 'city'>): string =>
  zone.department === null ? 'Todo el país' : (zone.city ?? zone.department);

/* "Entrega el mismo día", "Entrega en 3 días hábiles" o "Entrega en 2 a 5
   días hábiles". Los dos en 0 son el mismo dia. */
export const describeDeliveryDays = (min: number, max: number): string =>
  max === 0
    ? 'Entrega el mismo día'
    : min === max
      ? `Entrega en ${min} ${min === 1 ? 'día hábil' : 'días hábiles'}`
      : `Entrega en ${min} a ${max} días hábiles`;

export const describeZoneShipping = (zone: ZoneTerms, moneda = 'COP'): string => {
  switch (zone.shipping) {
    case 'FREE':
      return 'envío gratuito';
    case 'FREE_FROM_AMOUNT':
      return `envío gratuito en órdenes desde ${formatPesos(zone.freeShippingFrom ?? 0, moneda)} antes de IVA; en órdenes de menor valor, ${formatPesos(zone.shippingCost ?? 0, moneda)}`;
    case 'PAID':
      return `envío ${formatPesos(zone.shippingCost ?? 0, moneda)}`;
  }
};

/* "Antioquia: entrega en 2 días hábiles, envío gratuito." */
export const describeZone = (zone: ZoneTerms, moneda = 'COP'): string => {
  const entrega = describeDeliveryDays(zone.daysMin, zone.daysMax);
  return `${zoneName(zone)}: ${entrega.charAt(0).toLowerCase()}${entrega.slice(1)}, ${describeZoneShipping(zone, moneda)}.`;
};

/* "Sin entrega en Turbo y Necoclí.", o null sin exclusiones. */
export const describeExclusions = (exclusions: PlaceRef[]): string | null =>
  exclusions.length
    ? `Sin entrega en ${listaEnPalabras(exclusions.map((place) => place.city))}.`
    : null;

/* El envio de un proveedor que aun no tiene zonas, como se configuraba antes:
   gratis desde un monto, y el costo si no se llega. */
export const describeLegacyShipping = (
  terms: { freeShippingFrom?: number | null; shippingCost?: number | null },
  moneda = 'COP',
): string => {
  const gratis = terms.freeShippingFrom ?? null;
  const costo = terms.shippingCost ?? null;
  if (gratis === 0 || (gratis === null && !costo)) return 'Envío gratuito.';
  const desde = `en órdenes desde ${formatPesos(gratis ?? 0, moneda)} antes de IVA`;
  if (gratis !== null) {
    return costo
      ? `Envío gratuito ${desde}. En órdenes de menor valor, ${formatPesos(costo, moneda)}.`
      : `Envío gratuito ${desde}.`;
  }
  return `Envío: ${formatPesos(costo ?? 0, moneda)}.`;
};
