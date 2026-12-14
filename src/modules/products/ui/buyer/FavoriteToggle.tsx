'use client';

import { Heart } from 'react-feather';

import { useFavorite } from '../../hooks/useFavorites';

/* "Guardar en favoritos" como enlace de texto, para las lineas del carrito.
   Es de products, que es quien guarda los favoritos; el carrito lo recibe de
   la pagina, porque un modulo no importa otro. */
export const FavoriteToggle = ({ productId }: { productId: string }) => {
  const { canFavorite, isFavorite, toggle, isLoading } = useFavorite(productId);
  if (!canFavorite) return null;

  return (
    <button
      type='button'
      className={`line-action line-favorite${isFavorite ? ' is-active' : ''}`}
      aria-pressed={isFavorite}
      disabled={isLoading}
      onClick={toggle}
    >
      <Heart size={13} />
      {isFavorite ? 'En tus favoritos' : 'Guardar en favoritos'}
    </button>
  );
};

export default FavoriteToggle;
