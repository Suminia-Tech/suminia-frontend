import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Mail, MapPin } from 'react-feather';

import { COMMERCIAL_COMMITMENTS_PATH, DATA_POLICY_PATH, DATA_RESPONSIBLE } from '../config/legal';

/* El pie publico de Suminia. Sustituye al de la plantilla, que mostraba un
   telefono, una direccion y un correo de ejemplo, enlaces a paginas demo y
   tarjetas de pago que Suminia no recibe.

   Solo publica lo que esta confirmado: el correo de soporte y el pais. El
   telefono y la direccion se añaden en shared/config/legal.ts cuando la
   empresa los tenga, en vez de publicar un dato inventado.

   Va con estilos propios (site-footer en index.scss) porque el
   pie del tema esta pensado para una tienda: columnas de enlaces sueltas y un
   bloque de telefono que aqui no aplican. */

const COLUMNS = [
  {
    title: 'Plataforma',
    links: [
      { label: 'Inicio', href: '/' },
      { label: 'Quiénes somos', href: '/about' },
      { label: 'Catálogo', href: '/catalog' },
      { label: 'Blog', href: '/blog' },
    ],
  },
  {
    title: 'Empresas',
    links: [
      { label: 'Registrar tu empresa', href: '/register' },
      { label: 'Compromisos comerciales', href: COMMERCIAL_COMMITMENTS_PATH },
    ],
  },
];

const SiteFooter = () => (
  <footer className='site-footer'>
    <div className='container'>
      <div className='site-footer-cta'>
        <div>
          <p className='site-footer-cta-title'>Compra y vende medicamentos e insumos médicos entre empresas</p>
          <p className='site-footer-cta-text'>
            Farmacias, clínicas, IPS y proveedores validados en una misma plataforma.
          </p>
        </div>
        <Link href='/register' className='site-footer-cta-button'>
          Registrar tu empresa
          <ArrowRight size={16} />
        </Link>
      </div>

      <div className='site-footer-grid'>
        <div className='site-footer-brand'>
          <Link href='/' className='site-footer-logo' aria-label='Suminia'>
            <Image src='/assets/images/favicon/icon-192.png' width={30} height={30} alt='' />
            <Image src='/assets/images/logo.png' width={126} height={28} alt='Suminia' unoptimized />
          </Link>
          <p>
            Marketplace B2B de medicamentos, dispositivos médicos e insumos para el sector salud en Colombia.
          </p>
        </div>

        {COLUMNS.map((columna) => (
          <nav key={columna.title} className='site-footer-column' aria-label={columna.title}>
            <p className='site-footer-title'>{columna.title}</p>
            <ul className='site-footer-links'>
              {columna.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className='site-footer-column'>
          <p className='site-footer-title'>Contacto</p>
          <ul className='site-footer-links site-footer-contact'>
            <li>
              <Mail size={16} />
              <a href={`mailto:${DATA_RESPONSIBLE.email}`}>{DATA_RESPONSIBLE.email}</a>
            </li>
            <li>
              <MapPin size={16} />
              <span>{DATA_RESPONSIBLE.country}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className='site-footer-bottom'>
        <p>© {new Date().getFullYear()} Suminia. Todos los derechos reservados.</p>
        <Link href={DATA_POLICY_PATH}>Política de tratamiento de datos</Link>
      </div>
    </div>
  </footer>
);

export default SiteFooter;
