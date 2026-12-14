import { paymentTermsRows } from '../../lib/paymentTerms';
import type { Organization } from '../../model/organization.types';

/* Las condiciones de pago en filas de una data-list, donde se leen y no se
   editan. Varios descuentos van uno por linea dentro del mismo valor. */
const PaymentTermsSummary = ({ organization }: { organization: Organization }) => (
  <>
    {paymentTermsRows(organization).map(({ label, value }) => (
      <li key={label}>
        <span className='font-light'>{label}</span>
        <span>
          {Array.isArray(value)
            ? value.map((linea) => (
                <span key={linea} className='d-block'>
                  {linea}
                </span>
              ))
            : value}
        </span>
      </li>
    ))}
  </>
);

export default PaymentTermsSummary;
