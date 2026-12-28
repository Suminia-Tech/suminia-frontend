import Image from 'next/image';
import Link from 'next/link';

import { COMMERCIAL_COMMITMENTS_PATH, DATA_POLICY_PATH } from '../config/legal';
import { SITE_CONTACT, SITE_PATHS, SITE_SOCIAL } from '../config/site';
import { CookieSettingsButton } from './CookieSettingsButton';
import { SiteIcon } from './SiteIcon';

/* El pie publico de Suminia.

   Solo publica lo que esta confirmado. WhatsApp y las redes salen de
   shared/config/site.ts y no se pintan mientras esten vacios. */

const COLUMNS = [
  {
    title: 'Plataforma',
    links: [
      { label: 'Catálogo', href: SITE_PATHS.catalog },
      { label: 'Ecosistema Suminia', href: SITE_PATHS.ecosystem },
      { label: 'Nosotros', href: SITE_PATHS.about },
      { label: 'Cómo funciona Suminia', href: SITE_PATHS.howItWorks },
      { label: 'Blog', href: SITE_PATHS.blog },
    ],
  },
  {
    title: 'Accesos',
    links: [
      { label: 'Compradores', href: SITE_PATHS.buyers },
      { label: 'Proveedores', href: SITE_PATHS.suppliers },
      { label: 'Compromisos comerciales', href: COMMERCIAL_COMMITMENTS_PATH },
      { label: 'Crear cuenta', href: SITE_PATHS.register },
    ],
  },
];

const SiteFooter = () => {
  const social = SITE_SOCIAL.filter((item) => item.url);

  return (
    <footer className='site-ui site-footer'>
      <div className='site-width'>
        <div className='site-footer-grid'>
          <div>
            <Link href='/' aria-label='Suminia, inicio'>
              <Image src='/assets/images/site/logo.png' width={158} height={37} alt='Suminia' unoptimized />
            </Link>
            <p className='site-footer-tagline'>Tecnología para el abastecimiento en salud</p>
            {social.length > 0 && (
              <div className='site-footer-social'>
                {social.map((item) => (
                  <a key={item.icon} href={item.url} aria-label={`${item.label} de Suminia`} rel='noopener noreferrer' target='_blank'>
                    <SiteIcon name={item.icon} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} scroll={link.href !== SITE_PATHS.register}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2>Contacto</h2>
            <ul>
              <li>
                <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>
              </li>
              {SITE_CONTACT.whatsapp && (
                <li>
                  <a href={`https://wa.me/${SITE_CONTACT.whatsapp}`} rel='noopener noreferrer' target='_blank'>
                    WhatsApp Business
                  </a>
                </li>
              )}
              <li className='site-footer-text'>{SITE_CONTACT.city}</li>
            </ul>
          </div>
        </div>

        <div className='site-footer-bottom'>
          <span>© {new Date().getFullYear()} Suminia</span>
          <ul>
            <li>
              <Link href={DATA_POLICY_PATH}>Política de tratamiento de datos</Link>
            </li>
            <li>
              <CookieSettingsButton />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
