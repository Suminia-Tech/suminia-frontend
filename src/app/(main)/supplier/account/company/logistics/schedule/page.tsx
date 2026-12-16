import type { Metadata } from 'next';

import { ScheduleScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Horarios y días de distribución',
  description: 'Define los días de operación y los horarios límite para entregas.',
};

export default function SchedulePage() {
  return <ScheduleScreen />;
}
