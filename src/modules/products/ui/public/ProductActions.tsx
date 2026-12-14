'use client';

import { useState } from 'react';
import {
  Download,
  Facebook,
  Heart,
  Link2,
  Linkedin,
  Mail,
  MessageCircle,
  Share2,
  Twitter,
} from 'react-feather';
import { toast } from 'react-toastify';
import { Dropdown, DropdownMenu, DropdownToggle } from 'reactstrap';

import { useMounted } from '@/shared/hooks/useMounted';

import { useFavorite } from '../../hooks/useFavorites';
import { useOpenPublicDocument } from '../../hooks/useOpenPublicDocument';

interface ProductActionsProps {
  productId: string;
  productName: string;
  /** La ficha tecnica publicada, si la hay: sin ella no hay nada que descargar. */
  technicalSheetId?: string | null;
}

/* Favoritos, compartir y la ficha tecnica, en una sola barra debajo del
   nombre del producto.

   Compartir es un unico boton que abre la lista de canales: seis iconos
   sueltos ocupaban una fila entera y competian con el precio, que esta justo
   debajo. Los canales son enlaces directos a cada red y no el menu del sistema
   (navigator.share): en escritorio ese menu casi nunca existe. El enlace se
   arma con la direccion de la pagina, que solo existe en el navegador: por eso
   se espera a `mounted`. */
export const ProductActions = ({ productId, productName, technicalSheetId }: ProductActionsProps) => {
  const mounted = useMounted();
  const { canFavorite, isFavorite, toggle, isLoading } = useFavorite(productId);
  const { open, opening } = useOpenPublicDocument(productId);
  const [compartir, setCompartir] = useState(false);

  if (!mounted) return null;

  const url = window.location.href;
  const texto = `${productName} en Suminia`;
  const enc = encodeURIComponent;

  const redes = [
    { label: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/?text=${enc(`${texto}: ${url}`)}` },
    { label: 'Facebook', icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { label: 'LinkedIn', icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
    { label: 'X', icon: Twitter, href: `https://twitter.com/intent/tweet?text=${enc(texto)}&url=${enc(url)}` },
    {
      label: 'Correo electrónico',
      icon: Mail,
      href: `mailto:?subject=${enc(texto)}&body=${enc(`Producto disponible en Suminia: ${url}`)}`,
    },
  ];

  const copiar = async () => {
    setCompartir(false);
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Enlace copiado');
    } catch {
      toast.error('No se pudo copiar el enlace.');
    }
  };

  return (
    <div className='product-actions'>
      {canFavorite && (
        <button
          type='button'
          className={`product-action product-favorite${isFavorite ? ' is-active' : ''}`}
          aria-pressed={isFavorite}
          disabled={isLoading}
          onClick={toggle}
          title={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
        >
          <Heart size={16} />
          {isFavorite ? 'Guardado' : 'Guardar'}
        </button>
      )}

      <Dropdown isOpen={compartir} toggle={() => setCompartir(!compartir)} className='product-share'>
        <DropdownToggle tag='button' type='button' className='product-action'>
          <Share2 size={16} />
          Compartir
        </DropdownToggle>
        <DropdownMenu className='product-share-menu'>
          <ul>
            {redes.map(({ label, icon: Icon, href }) => (
              <li key={label}>
                <a href={href} target='_blank' rel='noreferrer' onClick={() => setCompartir(false)}>
                  <Icon size={15} />
                  {label}
                </a>
              </li>
            ))}
            <li>
              <button type='button' onClick={copiar}>
                <Link2 size={15} />
                Copiar enlace
              </button>
            </li>
          </ul>
        </DropdownMenu>
      </Dropdown>

      {technicalSheetId && (
        <button
          type='button'
          className='product-action'
          disabled={opening === technicalSheetId}
          onClick={() => open(technicalSheetId)}
          title='Descargar la ficha técnica'
        >
          <Download size={16} />
          Ficha técnica
        </button>
      )}
    </div>
  );
};

export default ProductActions;
