'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronRight, Home, Menu, User } from 'react-feather';
import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from 'reactstrap';

import { getAccountLabel, useAuth } from '@/modules/auth';
import { NotificationBell } from '@/modules/notifications';

import type { SidebarGroup } from './sidebar.types';

/* Barra superior: migas a la izquierda; a la derecha la campana y quien esta
   dentro, con su menu: "Perfil y seguridad" y "Cerrar sesion".

   Las migas salen de la propia navegacion en vez de una lista aparte: si una
   entrada cambia de nombre, la miga cambia con ella y no hay dos sitios que
   mantener de acuerdo. */

interface AreaTopbarProps {
  groups: SidebarGroup[];
  homeHref: string;
  onOpenMenu: () => void;
}

const initials = (name: string | undefined): string =>
  (name ?? '?')
    .split(' ')
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

const AreaTopbar = ({ groups, homeHref, onOpenMenu }: AreaTopbarProps) => {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  /* La entrada mas larga que casa con la ruta actual: asi una subruta como
     /account/company encuentra "Mi empresa" y no se queda en "Resumen". */
  const casa = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  /* Cuanto casa una entrada: por su ruta o por las que tambien son suyas, las
     pestañas con URL propia (Pagos > Por facturar). */
  const largo = (item: { href: string; matches?: string[] }) =>
    Math.max(-1, ...[item.href, ...(item.matches ?? [])].filter(casa).map((href) => href.length));
  /* Perfil y seguridad no esta en el panel lateral —es de la persona, no de la
     empresa— sino en el menu del usuario. Se suma aqui para que sus dos
     pestañas tengan miga. */
  const area = `/${pathname.split('/')[1]}`;
  const usuario = `${area}/account/profile`;
  const conUsuario: SidebarGroup[] = [
    ...groups,
    {
      label: 'Perfil y seguridad',
      icon: User,
      items: [
        { label: 'Perfil', href: usuario, icon: User },
        { label: 'Seguridad', href: `${area}/account/security`, icon: User },
      ],
    },
  ];
  const current = conUsuario
    .flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })))
    .filter((item) => largo(item) >= 0)
    .sort((a, b) => largo(b) - largo(a))[0];

  return (
    <header className='area-topbar'>
      <div className='area-topbar-left'>
        <button
          type='button'
          className='area-topbar-menu'
          onClick={onOpenMenu}
          aria-label='Abrir menú'
        >
          <Menu size={20} />
        </button>

        <nav className='area-breadcrumb' aria-label='Ruta'>
          <Link href={homeHref} aria-label='Inicio'>
            <Home size={15} />
          </Link>
          {current && (
            <>
              <ChevronRight size={14} />
              <span className='font-light'>{current.group}</span>
              <ChevronRight size={14} />
              <strong>{current.label}</strong>
            </>
          )}
        </nav>
      </div>

      <div className='area-topbar-right'>
        <NotificationBell variant='panel' />
        <Dropdown
          className='area-topbar-user'
          isOpen={menuOpen}
          toggle={() => setMenuOpen(!menuOpen)}
        >
          <DropdownToggle tag='button' type='button'>
            <span className='area-avatar'>{initials(user?.name)}</span>
            <span className='area-topbar-name'>{user?.name}</span>
          </DropdownToggle>
          <DropdownMenu end>
            <DropdownItem header>{getAccountLabel(user)}</DropdownItem>
            <DropdownItem tag={Link} href={usuario}>
              Perfil y seguridad
            </DropdownItem>
            <DropdownItem onClick={logout}>Cerrar sesión</DropdownItem>
          </DropdownMenu>
        </Dropdown>
      </div>
    </header>
  );
};

export default AreaTopbar;
