import { Clock } from 'react-feather';

/* El tiempo de lectura, resaltado en pastilla. Es lo primero que se mira para
   decidir si se abre un articulo, y en texto gris junto a la fecha se perdia.
   El mismo en la tarjeta y en la cabecera del articulo. */
export const ReadingTime = ({ minutes }: { minutes: number }) => (
  <span className='blog-reading-time'>
    <Clock size={13} aria-hidden='true' />
    {minutes} {minutes === 1 ? 'minuto' : 'minutos'} de lectura
  </span>
);

export default ReadingTime;
