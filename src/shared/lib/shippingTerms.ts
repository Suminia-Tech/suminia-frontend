/* Las condiciones de entrega de un proveedor en las palabras que lee el
   comprador: la ficha del producto y la que revisa Suminia dicen lo mismo. */

export type ZoneShippingCode = 'FREE' | 'FREE_FROM_AMOUNT' | 'PAID';

export interface ShippingTerms {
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

/* "Entrega el mismo día", "Entrega en 3 días hábiles" o "Entrega en 2 a 5
   días hábiles". Los dos en 0 son el mismo dia. */
export const describeDeliveryDays = (min: number, max: number): string =>
  max === 0
    ? 'Entrega el mismo día'
    : min === max
      ? `Entrega en ${min} ${min === 1 ? 'día hábil' : 'días hábiles'}`
      : `Entrega en ${min} a ${max} días hábiles`;

export const describeZoneShipping = (
  zone: ShippingTerms,
  moneda = 'COP',
): string => {
  switch (zone.shipping) {
    case 'FREE':
      return 'envío gratuito';
    case 'FREE_FROM_AMOUNT':
      return `envío gratuito en órdenes desde ${formatPesos(zone.freeShippingFrom ?? 0, moneda)} antes de IVA; en órdenes de menor valor, ${formatPesos(zone.shippingCost ?? 0, moneda)}`;
    case 'PAID':
      return `envío ${formatPesos(zone.shippingCost ?? 0, moneda)}`;
  }
};

/* "Sin entrega en Turbo y Necoclí.", o null sin exclusiones. */
export const describeExclusions = (exclusions: PlaceRef[]): string | null =>
  exclusions.length
    ? `Sin entrega en ${listaEnPalabras(
        exclusions.map((place) => place.city || `${place.department} (todo el departamento)`),
      )}.`
    : null;
