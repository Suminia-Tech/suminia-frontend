import type { Metadata } from 'next';

import { MyOrdersScreen } from '@/modules/orders';
import { DeliveryLocationFilter } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Mis pedidos',
  description: 'Consulta, gestiona y realiza el seguimiento de tus pedidos en Suminia.',
};

export default function PedidosPage() {
  return (
    <div className='dashboard-profile'>
      <MyOrdersScreen LocationFilter={DeliveryLocationFilter} />
    </div>
  );
}
