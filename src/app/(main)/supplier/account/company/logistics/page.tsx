import type { Metadata } from 'next';

import { LogisticsHomeScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Condiciones logísticas',
  description: 'Configura la cobertura, las tarifas y los tiempos de entrega de tu empresa.',
};

export default function LogisticsPage() {
  return <LogisticsHomeScreen />;
}
