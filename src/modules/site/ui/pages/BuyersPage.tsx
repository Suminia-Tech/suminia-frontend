import Link from 'next/link';
import type { ReactNode } from 'react';

import { SITE_PATHS } from '@/shared/config/site';
import { SectionHead, SiteIcon } from '@/shared/ui';

import { GUIDES } from '../../lib/content';
import { GuideSteps } from '../common/GuideSteps';

/* La guia de compradores. La tabla dice exactamente lo que hace hoy la tienda:
   sin cuenta se busca y se leen las fichas; precios y pedidos piden una cuenta
   verificada. */
const ACCESS: { action: string; visitor: boolean }[] = [
  { action: 'Buscar productos y consultar sus presentaciones', visitor: true },
  { action: 'Abrir fichas técnicas y registros sanitarios publicados', visitor: true },
  { action: 'Consultar precios y condiciones de entrega', visitor: false },
  { action: 'Agregar productos al carrito y confirmar pedidos', visitor: false },
  { action: 'Administrar sedes de entrega y hacer seguimiento a los pedidos', visitor: false },
];

const Allowed = ({ allowed }: { allowed: boolean }) => (
  <td>
    {allowed ? <SiteIcon name='check' /> : <i aria-hidden='true' />}
    <span className='visually-hidden'>{allowed ? 'Sí' : 'No'}</span>
  </td>
);

export const BuyersPage = ({ products }: { products: ReactNode }) => {
  const guide = GUIDES.buyer;

  return (
    <div className='site-ui site-page site-width'>
      <section className='site-intro'>
        <div>
          <h1>{guide.title}</h1>
          <p className='site-section-lead'>
            Crea tu cuenta, completa la verificación y consulta precios y condiciones de todo el catálogo.
          </p>
          <div className='site-actions'>
            <Link className='site-btn' href={guide.href} scroll={false}>
              {guide.action} <SiteIcon name='arrow' />
            </Link>
            <Link className='site-btn is-secondary' href={SITE_PATHS.catalog}>
              Explorar catálogo
            </Link>
          </div>
        </div>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada */}
          <img
            src='/assets/images/site/buyer.webp'
            alt='Profesional de la salud consulta el catálogo en un computador portátil'
          />
        </figure>
      </section>

      <section className='site-block guide-card'>
        <SectionHead title='Cuatro pasos para comprar' />
        <GuideSteps steps={guide.steps} />
      </section>

      <section className='site-block'>
        <SectionHead title='Qué puedes hacer con y sin cuenta' />
        <table className='access-table'>
          <thead>
            <tr>
              <th scope='col'>Acción</th>
              <th scope='col'>Sin cuenta</th>
              <th scope='col'>Cuenta verificada</th>
            </tr>
          </thead>
          <tbody>
            {ACCESS.map((row) => (
              <tr key={row.action}>
                <th scope='row'>{row.action}</th>
                <Allowed allowed={row.visitor} />
                <Allowed allowed />
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className='site-block'>{products}</section>
    </div>
  );
};

export default BuyersPage;
