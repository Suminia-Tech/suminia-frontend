import type { Metadata } from 'next';

import { ShippingRatesScreen } from '@/modules/organizations';

export const metadata: Metadata = {
  title: 'Tarifas de envío',
  description: 'Establece los costos de envío y las condiciones de gratuidad.',
};

export default function ShippingRatesPage() {
  return <ShippingRatesScreen />;
}
