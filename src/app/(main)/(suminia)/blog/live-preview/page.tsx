import type { Metadata } from 'next';

import { LivePreviewScreen } from '@/modules/blog';

/* El interior del iframe de vista previa del editor. Sin cabecera ni pie: es
   el articulo solo, al ancho del panel. Nunca se indexa. */
export const metadata: Metadata = {
  title: 'Vista previa',
  robots: { index: false, follow: false },
};

export default function BlogLivePreviewPage() {
  return <LivePreviewScreen />;
}
