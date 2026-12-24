import { formatPesos } from '@/shared/lib/shippingTerms';

import type { Organization } from '../model/organization.types';

/* Las condiciones de pago pesan en las finanzas de Suminia: una vez
   registradas, la empresa ya no las cambia desde su panel, sino
   solicitandolo. Es la misma regla que aplica el backend. */
export const paymentTermsLocked = (organization: Organization): boolean =>
  organization.paymentTermDays != null;

export const describePaymentMode = (paymentTermDays: number | null | undefined): string =>
  paymentTermDays == null
    ? 'Sin registrar'
    : paymentTermDays === 0
      ? 'De contado'
      : `Crédito a ${paymentTermDays} días`;

/* Cada descuento en su propia linea: "2 % si paga dentro de 15 días". */
export const describeEarlyPaymentDiscounts = (organization: Organization): string[] =>
  organization.offersEarlyPaymentDiscount
    ? (organization.earlyPaymentDiscounts ?? []).map(
        ({ rate, days }) => `${rate} % si paga dentro de ${days} días`,
      )
    : [];

/* Las filas etiqueta/valor de las condiciones de pago, para las vistas de
   lectura: la del proveedor con las condiciones bloqueadas y la del
   personal de Suminia. */
export const paymentTermsRows = (
  organization: Organization,
): { label: string; value: string | string[] }[] => {
  const credito = (organization.paymentTermDays ?? 0) > 0;
  const descuentos = describeEarlyPaymentDiscounts(organization);
  return [
    { label: 'Modalidad de pago', value: describePaymentMode(organization.paymentTermDays) },
    ...(credito
      ? [
          {
            label: 'Cupo de crédito',
            value:
              organization.supplierCreditLimit != null
                ? formatPesos(organization.supplierCreditLimit)
                : 'Sin registrar',
          },
        ]
      : []),
    {
      label: 'Descuentos por pronto pago',
      value:
        descuentos.length > 0
          ? descuentos
          : organization.offersEarlyPaymentDiscount === false
            ? 'No ofrece'
            : 'Sin registrar',
    },
    ...(organization.paymentNotes
      ? [{ label: 'Información adicional', value: organization.paymentNotes }]
      : []),
  ];
};
