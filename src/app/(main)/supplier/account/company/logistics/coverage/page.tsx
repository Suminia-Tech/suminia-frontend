import type { Metadata } from 'next';

import { CoverageScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Cobertura de distribución',
  description: 'Define los destinos en los que realizas entregas.',
};

export default function CoveragePage() {
  return <CoverageScreen />;
}
