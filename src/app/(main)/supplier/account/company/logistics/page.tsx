import type { Metadata } from 'next';

import { SupplierCompanyScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Condiciones logísticas',
  description: 'Los destinos que atiendes, con el tiempo de entrega y el costo de envío de cada uno.',
};

export default function LogisticaPage() {
  return (
    <div className='dashboard-profile'>
      <SupplierCompanyScreen section='logistica' />
    </div>
  );
}
