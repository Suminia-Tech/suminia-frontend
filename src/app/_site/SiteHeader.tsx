'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { getAccountPath, getUserArea, useAuth } from '@/modules/auth';
import { CartWidget } from '@/modules/cart';
import { NotificationBell } from '@/modules/notifications';
import { DeliveryCityPicker } from '@/modules/organizations';
import { SITE_PATHS } from '@/shared/config/site';
import { useMounted } from '@/shared/hooks/useMounted';
import { SiteIcon, useSessionHint } from '@/shared/ui';

import { AccountMenu } from './AccountMenu';
import { CategoriesMenu } from './CategoriesMenu';
import { VisitorCityPicker } from './VisitorCityPicker';

/* La cabecera del sitio publico y de la tienda.

   Al bajar se queda la fila del buscador y se recoge el menu; al subir vuelve.
   Un comprador ve "Mis pedidos" y "Mi cuenta" en lugar de las guias para
   registrarse, que ya no le sirven. */

const VISITOR_NAV = [
  { label: 'Catálogo', href: SITE_PATHS.catalog },
  { label: 'Compradores', href: SITE_PATHS.buyers },
  { label: 'Proveedores', href: SITE_PATHS.suppliers },
  { label: 'Ecosistema Suminia', href: SITE_PATHS.ecosystem },
  { label: 'Nosotros', href: SITE_PATHS.about },
  { label: 'Blog', href: SITE_PATHS.blog },
];

const buyerNav = (account: string) => [
  { label: 'Catálogo', href: SITE_PATHS.catalog },
  { label: 'Mis pedidos', href: '/buyer/orders' },
  { label: 'Ecosistema Suminia', href: SITE_PATHS.ecosystem },
  { label: 'Nosotros', href: SITE_PATHS.about },
  { label: 'Blog', href: SITE_PATHS.blog },
  { label: 'Mi cuenta', href: account },
];

/** Cuanto hay que bajar para que el menu se recoja. */
const COMPACT_AFTER = 160;

const useCompact = (): boolean => {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    let previous = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - previous) < 6) return;
      setCompact(now > COMPACT_AFTER && now > previous);
      previous = now;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return compact;
};

const SearchForm = () => {
  const router = useRouter();
  const [term, setTerm] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const query = term.trim();
    router.push(query ? `/catalog?search=${encodeURIComponent(query)}` : '/catalog');
  };

  return (
    /* `action` y `name` son el respaldo: si el JavaScript no llega a cargar, el
       navegador envia la busqueda al catalogo por su cuenta. */
    <form className='site-search' role='search' action={SITE_PATHS.catalog} onSubmit={submit}>
      <label className='visually-hidden' htmlFor='site-search'>
        Buscar en el catálogo
      </label>
      <input
        id='site-search'
        name='search'
        type='search'
        autoComplete='off'
        placeholder='Producto, marca o referencia'
        value={term}
        onChange={(event) => setTerm(event.target.value)}
      />
      <button type='submit' aria-label='Buscar'>
        <SiteIcon name='search' />
      </button>
    </form>
  );
};

export const SiteHeader = () => {
  const pathname = usePathname() ?? '';
  const compact = useCompact();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, hydrated } = useAuth();
  const mounted = useMounted();
  const expected = useSessionHint();
  const waiting = expected && !(mounted && hydrated);
  const isBuyer = mounted && isAuthenticated && getUserArea(user) === 'buyer';
  const account = getAccountPath(user);
  const links = isBuyer && account ? buyerNav(account) : VISITOR_NAV;
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={`site-ui site-header${compact ? ' is-compact' : ''}`}>
      <div className='site-width'>
        <div className='site-header-bar'>
          <div className='site-header-brand'>
            <Link href='/' className='site-logo' aria-label='Suminia, inicio'>
              <Image src='/assets/images/site/logo.png' width={158} height={37} alt='' priority unoptimized />
            </Link>
            <div className='site-header-location'>
              {isBuyer ? <DeliveryCityPicker /> : !waiting && <VisitorCityPicker />}
            </div>
          </div>
          <SearchForm />
          <div className='site-header-tools'>
            <AccountMenu />
            <ul>
              <NotificationBell variant='store' />
              <CartWidget />
            </ul>
            <button
              type='button'
              className='site-burger'
              aria-label='Menú'
              aria-expanded={menuOpen}
              aria-controls='site-nav'
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <SiteIcon name={menuOpen ? 'close' : 'menu'} />
            </button>
          </div>
        </div>
      </div>
      <nav
        id='site-nav'
        className={`site-nav${menuOpen ? ' is-open' : ''}${waiting ? ' is-waiting' : ''}`}
        aria-label='Principal'
      >
        <CategoriesMenu onNavigate={closeMenu} />
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className='site-nav-link'
            aria-current={
              pathname === link.href || pathname.startsWith(`${link.href}/`) ? 'page' : undefined
            }
            onClick={closeMenu}
          >
            {link.label}
          </Link>
        ))}
        {!isAuthenticated && !waiting && (
          <Link className='site-btn site-nav-signup' href={SITE_PATHS.register} scroll={false} onClick={closeMenu}>
            Crear cuenta
          </Link>
        )}
      </nav>
    </header>
  );
};

export default SiteHeader;
