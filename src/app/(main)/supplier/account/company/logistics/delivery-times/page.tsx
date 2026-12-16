import type { Metadata } from 'next';

import { DeliveryTimesScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Tiempos de entrega',
  description: 'Configura los tiempos estimados de entrega por zonas.',
};

export default function DeliveryTimesPage() {
  return <DeliveryTimesScreen />;
}
