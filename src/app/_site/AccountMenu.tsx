'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from 'reactstrap';

import { OPENLOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { getAccountLabel, getAccountPath, useAuth } from '@/modules/auth';
import { SITE_PATHS } from '@/shared/config/site';
import { useMounted } from '@/shared/hooks/useMounted';
import { SiteIcon, useSessionHint } from '@/shared/ui';
import { useAppDispatch } from '@/store/hooks';

/* El acceso: "Iniciar sesión" y "Crear cuenta" para quien llega, y el menu de la
   cuenta para quien ya entro.

   El servidor no ve la sesion: hasta hidratar no se sabe quien es. Si la cookie
   dice que hay alguien dentro, el hueco se queda vacio en lugar de ofrecer
   "Iniciar sesión" y cambiarlo un instante despues. Ver useMounted y
   shared/lib/sessionHint. */
export const AccountMenu = () => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, hydrated, logout } = useAuth();
  const mounted = useMounted();
  const expected = useSessionHint();
  const [open, setOpen] = useState(false);

  if (expected && !(mounted && hydrated)) {
    return <span className='site-account-pending' aria-hidden='true' />;
  }

  if (!mounted || !isAuthenticated) {
    return (
      <>
        <button type='button' className='site-link site-login' onClick={() => dispatch(OPENLOGINMODAL())}>
          Iniciar sesión
        </button>
        <Link className='site-btn site-signup' href={SITE_PATHS.register} scroll={false}>
          Crear cuenta
        </Link>
      </>
    );
  }

  const account = getAccountPath(user);
  return (
    <Dropdown className='site-account' isOpen={open} toggle={() => setOpen(!open)}>
      <DropdownToggle tag='button' type='button' className='site-account-toggle'>
        <SiteIcon name='account' />
        <span>{user?.name}</span>
        <SiteIcon name='chevron' className='site-nav-chevron' />
      </DropdownToggle>
      <DropdownMenu end>
        {/* A la cuenta, no a la portada del area: para el comprador `getHomePath`
            es la tienda, y esta entrada recargaba la misma pagina. */}
        {account && (
          <>
            <DropdownItem href={account}>{getAccountLabel(user)}</DropdownItem>
            {/* Los datos y la contraseña de quien entra: son de la persona y no
                de la empresa. */}
            <DropdownItem href={`${account}/profile`}>Perfil y seguridad</DropdownItem>
          </>
        )}
        <DropdownItem
          onClick={() => {
            setOpen(false);
            logout();
          }}
        >
          Cerrar sesión
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
};

export default AccountMenu;
