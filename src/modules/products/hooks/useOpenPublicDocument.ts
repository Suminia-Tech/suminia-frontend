import { useCallback, useState } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useGetPublicDocumentUrlMutation } from '../api/productsApi';

/* Lo mismo que useOpenDocument, con el enlace de los documentos que ve el
   comprador. La pestaña se abre dentro del mismo clic y despues se le pone la
   direccion: abrirla al volver la respuesta ya no cuenta como gesto del
   usuario, y el navegador la bloquea como ventana emergente. */
export const useOpenPublicDocument = (productId: string) => {
  const [getUrl] = useGetPublicDocumentUrlMutation();
  const [opening, setOpening] = useState<string | null>(null);

  const open = useCallback(
    async (documentId: string) => {
      const tab = window.open('', '_blank');
      setOpening(documentId);
      try {
        const { data } = await getUrl({ productId, documentId }).unwrap();
        (tab ?? window).location.assign(data.url);
      } catch (err) {
        tab?.close();
        toast.error(extractErrorMessage(err, 'No se pudo abrir el documento.'));
      } finally {
        setOpening(null);
      }
    },
    [productId, getUrl],
  );

  return { open, opening };
};
