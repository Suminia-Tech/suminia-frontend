import type { Metadata } from 'next';

import { ActivityScreen } from '@/modules/insights';

export const metadata: Metadata = {
  title: 'Historial de actividad',
  description: 'Qué ha sucedido en la plataforma y quién realizó cada acción.',
};

export default function ActivityPage() {
  return <ActivityScreen />;
}
