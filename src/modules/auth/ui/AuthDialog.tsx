'use client';

import type { ReactNode } from 'react';
import { Modal } from 'reactstrap';

import type { SiteIconName } from '@/shared/lib/siteIcons';
import { SiteIcon } from '@/shared/ui';

/* La ventana de acceso: una sola para iniciar sesion, crear la cuenta y
   recuperar la contraseña. Mide lo mismo en las tres vistas, a lo ancho y a lo
   alto: el interruptor cambia lo de dentro y el marco no se mueve. La medida la
   pone el registro, que es el que mas datos pide; en las otras dos, que solo
   piden uno o dos, el espacio de la derecha lo ocupa un panel. */

export type AuthView = 'login' | 'register' | 'forgot';

const TABS: { view: AuthView; label: string }[] = [
  { view: 'login', label: 'Iniciar sesión' },
  { view: 'register', label: 'Crear cuenta' },
];

const HIGHLIGHTS: { icon: SiteIconName; text: string }[] = [
  { icon: 'shield', text: 'Proveedores verificados' },
  { icon: 'lock', text: 'Precios para cuentas verificadas' },
  { icon: 'distributor', text: 'Seguimiento de pedidos' },
];

interface AuthDialogProps {
  isOpen: boolean;
  view: AuthView;
  onView: (view: AuthView) => void;
  onClose: () => void;
  children: ReactNode;
}

export const AuthDialog = ({ isOpen, view, onView, onClose, children }: AuthDialogProps) => (
  <Modal
    isOpen={isOpen}
    toggle={onClose}
    className='site-ui site-dialog auth-dialog'
    labelledBy='auth-title'
    /* Un clic fuera perderia un registro a medio llenar. */
    backdrop={view === 'register' ? 'static' : true}
  >
    <button type='button' className='site-dialog-close' aria-label='Cerrar' onClick={onClose}>
      <SiteIcon name='close' />
    </button>
    {/* Recuperar la contraseña es parte de iniciar sesion: el interruptor sigue
        ahi, con esa opcion marcada. */}
    <div className='site-segmented auth-tabs' role='group' aria-label='Acceso'>
      {TABS.map((tab) => (
        <button
          key={tab.view}
          type='button'
          aria-pressed={tab.view === (view === 'forgot' ? 'login' : view)}
          onClick={() => onView(tab.view)}
        >
          {tab.label}
        </button>
      ))}
    </div>
    {view === 'register' ? (
      children
    ) : (
      <div className='auth-split'>
        {children}
        <ul className='auth-aside'>
          {HIGHLIGHTS.map((item) => (
            <li key={item.icon}>
              <SiteIcon name={item.icon} />
              {item.text}
            </li>
          ))}
        </ul>
      </div>
    )}
  </Modal>
);

export default AuthDialog;
