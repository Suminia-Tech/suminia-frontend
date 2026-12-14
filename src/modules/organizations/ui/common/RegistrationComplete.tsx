import Link from 'next/link';
import { CheckCircle } from 'react-feather';

import type { OrganizationKind } from '../../hooks/useOrganizationAdmin';

/* La confirmacion de que el registro llego al 100 % y quedo en revision. Sin
   ella, la barra completa y la solicitud enviada no le decian al usuario que
   ya no le falta nada ni que sigue: esperar a Suminia, y mientras tanto, si
   es proveedor, preparar sus productos. */
const RegistrationComplete = ({ kind }: { kind: OrganizationKind }) => (
  <div className='registration-complete'>
    <CheckCircle size={30} />
    <h3>Has completado el registro de tu {kind === 'buyer' ? 'organización' : 'empresa'}</h3>
    <p className='font-light'>
      Nuestro equipo revisará la información y la documentación que nos has proporcionado. Te
      notificaremos por correo electrónico y a través de la plataforma una vez finalice el
      proceso de validación.
    </p>
    {kind === 'supplier' && (
      <>
        <p className='font-light'>
          Mientras tanto, puedes avanzar en la creación de tu portafolio de productos.
        </p>
        <Link href='/supplier/products' className='btn btn-primary btn-sm'>
          Ir a mis productos
        </Link>
      </>
    )}
  </div>
);

export default RegistrationComplete;
