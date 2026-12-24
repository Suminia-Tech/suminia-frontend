/* Asterisco rojo de campo obligatorio, junto a la etiqueta. Se oculta a los
   lectores de pantalla: para ellos el campo ya se anuncia con su error al
   validar, y leer "asterisco" en cada etiqueta solo estorba. */
const RequiredMark = () => (
  <span className='required-mark' aria-hidden='true'>
    *
  </span>
);

export default RequiredMark;
