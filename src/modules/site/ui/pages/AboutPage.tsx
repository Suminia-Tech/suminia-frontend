import Link from 'next/link';

import { SITE_PATHS } from '@/shared/config/site';
import type { SiteIconName } from '@/shared/lib/siteIcons';
import { SiteIcon } from '@/shared/ui';

/* La presentacion institucional. El texto es el que entrego Suminia y se publica
   tal cual: aqui solo se ordena.

   Esta pensada para leerse en una pasada: la presentacion cabe junto a la foto
   en la primera pantalla, el proposito es lo unico que se destaca, y lo demas va
   en bloques cortos de dos columnas con el mismo cuerpo de texto. */

const VALUES: { icon: SiteIconName; label: string }[] = [
  { icon: 'shield', label: 'Confianza y transparencia' },
  { icon: 'tech', label: 'Innovación con propósito' },
  { icon: 'check', label: 'Calidad y seguridad' },
  { icon: 'account', label: 'Crecimiento colaborativo' },
  { icon: 'insights', label: 'Excelencia y eficiencia' },
  { icon: 'circular', label: 'Sostenibilidad y responsabilidad' },
];

export const AboutPage = () => (
  <div className='site-ui site-page site-width about-page'>
    <section className='about-intro'>
      <div>
        <h1>Quiénes somos</h1>
        <p>
          Somos una empresa tecnológica que conecta proveedores y compradores del sector salud,
          transformando el abastecimiento mediante soluciones digitales que impulsan la eficiencia, la
          transparencia y la competitividad.
        </p>
        <div className='site-actions'>
          <Link className='site-btn' href={SITE_PATHS.howItWorks}>
            Cómo funciona Suminia <SiteIcon name='arrow' />
          </Link>
          <Link className='site-btn is-secondary' href={SITE_PATHS.ecosystem}>
            Ecosistema Suminia
          </Link>
        </div>
      </div>
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada */}
        <img
          src='/assets/images/site/warehouse.webp'
          alt='Bodega de medicamentos e insumos con estanterías a ambos lados'
        />
      </figure>
    </section>

    <section className='about-purpose'>
      <h2>Nuestro propósito</h2>
      <p>
        Transformar la manera en que el sector salud se abastece, conectando oportunidades, optimizando
        recursos y facilitando el acceso a productos y servicios que contribuyen al bienestar de las
        personas.
      </p>
    </section>

    <section className='about-pair'>
      <div>
        <h2>Misión</h2>
        <p>
          Impulsar la transformación digital del abastecimiento en salud mediante soluciones tecnológicas
          innovadoras y vanguardistas que mejoren los procesos comerciales, optimicen recursos y generen
          valor para el ecosistema de salud.
        </p>
      </div>
      <div>
        <h2>Visión</h2>
        <p>
          Ser líder mundial en la transformación digital del abastecimiento, construyendo un ecosistema de
          salud más conectado, eficiente, inteligente y sostenible, que contribuya al bienestar de los
          pacientes.
        </p>
      </div>
    </section>

    <section className='about-values'>
      <h2>Valores corporativos</h2>
      <ul>
        {VALUES.map((value) => (
          <li key={value.label}>
            <SiteIcon name={value.icon} />
            {value.label}
          </li>
        ))}
      </ul>
    </section>

    <section className='about-pair is-surface'>
      <div>
        <h2>Política de calidad</h2>
        <p>
          Nos comprometemos con la satisfacción de nuestros usuarios, el cumplimiento de los requisitos
          aplicables, la seguridad de la información, la confiabilidad de nuestros procesos y la mejora
          continua.
        </p>
      </div>
      <div>
        <h2>Compromiso con la sostenibilidad</h2>
        <p>
          Promovemos la digitalización, el aprovechamiento responsable de los recursos y la reducción del
          desperdicio, contribuyendo al desarrollo económico, social y ambiental de un ecosistema de salud
          sostenible.
        </p>
      </div>
    </section>
  </div>
);

export default AboutPage;
