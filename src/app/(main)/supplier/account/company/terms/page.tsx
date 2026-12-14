import type { Metadata } from 'next';

import { SupplierCompanyScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Condiciones comerciales',
  description: 'El monto mínimo de pedido, la modalidad de pago y la cuenta donde recibes tus pagos.',
};

export default function CondicionesPage() {
  return (
    <div className='dashboard-profile'>
      <SupplierCompanyScreen section='condiciones' />
    </div>
  );
}
