'use client';

import { useRouter } from 'next/navigation';
import { FileText } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useCreateQuoteMutation } from '../../api/ordersApi';
import { useQuotePdf } from '../../hooks/useQuotePdf';

/* La cotizacion formal sale del carrito tal como esta: la clinica la descarga,
   la pasa a aprobacion y, aprobada, la convierte en pedido a esos precios.
   Va en el carrito porque es ahi donde se arma la compra. */
export const CreateQuoteButton = () => {
  const router = useRouter();
  const [create, { isLoading }] = useCreateQuoteMutation();
  const { download, downloading } = useQuotePdf();

  const cotizar = async () => {
    try {
      const quote = (await create().unwrap()).data;
      toast.success(`Cotización ${quote.code} lista`);
      await download(quote.id, quote.code);
      router.push(`/buyer/account/quotes/${quote.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'No se pudo crear la cotización.'));
    }
  };

  /* Solo el boton, debajo de "Continuar compra": no toda institucion
     descarga la cotizacion para pedir una aprobacion, y el texto que lo
     explicaba ocupaba mas que el resumen. Lo que hace queda en el title. */
  return (
    <button
      type='button'
      className='btn btn-outline-secondary btn-full btn-with-icon quote-from-cart'
      title='Genera y descarga una cotización formal con los productos de tu carrito.'
      disabled={isLoading || downloading !== null}
      onClick={cotizar}
    >
      <FileText size={15} /> {isLoading || downloading ? 'Preparando...' : 'Generar cotización'}
    </button>
  );
};

export default CreateQuoteButton;
