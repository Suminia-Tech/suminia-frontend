import type { Metadata } from 'next';
import type { Icon } from 'react-feather';
import { Award, CheckCircle, Eye, Globe, Shield, Target, TrendingUp, Users, Zap } from 'react-feather';
import { Container } from 'reactstrap';

import BreadCrumb from '@/_template/Components/Element/BreadCrumb';
import Layout6 from '@/_template/Layout/Layout6';

export const metadata: Metadata = {
  title: 'Quiénes somos',
  description:
    'Suminia es una empresa tecnológica que conecta proveedores y compradores del sector salud para hacer el abastecimiento más eficiente, transparente y competitivo.',
};

/* La presentacion institucional de Suminia, enlazada desde el pie. El texto es
   el que entrego Suminia y se publica tal cual.

   No va como pagina legal de texto corrido: proposito, mision, vision y
   valores se leen mejor en bloques, de modo que la pagina se ordena de lo
   general —quienes somos y el proposito— a lo concreto —valores y politicas—. */

const VALUES: { icon: Icon; label: string }[] = [
  { icon: Shield, label: 'Confianza y transparencia' },
  { icon: Zap, label: 'Innovación con propósito' },
  { icon: Award, label: 'Calidad y seguridad' },
  { icon: Users, label: 'Crecimiento colaborativo' },
  { icon: TrendingUp, label: 'Excelencia y eficiencia' },
  { icon: Globe, label: 'Sostenibilidad y responsabilidad' },
];

const AboutCard = ({ icon: IconComponent, title, children }: { icon: Icon; title: string; children: string }) => (
  <div className='about-card'>
    <span className='about-card-icon'>
      <IconComponent size={22} />
    </span>
    <h3>{title}</h3>
    <p>{children}</p>
  </div>
);

export default function AboutPage() {
  return (
    <Layout6 isCategories={true}>
      <BreadCrumb parent={'Quiénes somos'} title={'Quiénes somos'} />
      <section className='section-b-space'>
        <Container>
          <div className='about-page'>
            <div className='about-intro'>
              <p className='about-eyebrow'>Quiénes somos</p>
              <p className='about-lead'>
                Somos una empresa tecnológica que conecta proveedores y compradores del sector salud,
                transformando el abastecimiento mediante soluciones digitales que impulsan la eficiencia, la
                transparencia y la competitividad.
              </p>
            </div>

            <div className='about-purpose'>
              <p className='about-eyebrow'>Nuestro propósito</p>
              <p>
                Transformar la manera en que el sector salud se abastece, conectando oportunidades, optimizando
                recursos y facilitando el acceso a productos y servicios que contribuyen al bienestar de las
                personas.
              </p>
            </div>

            <div className='about-grid about-grid-2'>
              <AboutCard icon={Target} title='Misión'>
                Impulsar la transformación digital del abastecimiento en salud mediante soluciones tecnológicas
                innovadoras y vanguardistas que mejoren los procesos comerciales, optimicen recursos y generen valor
                para el ecosistema de salud.
              </AboutCard>
              <AboutCard icon={Eye} title='Visión'>
                Ser líder mundial en la transformación digital del abastecimiento, construyendo un ecosistema de
                salud más conectado, eficiente, inteligente y sostenible, que contribuya al bienestar de los
                pacientes.
              </AboutCard>
            </div>

            <div className='about-block'>
              <h2 className='about-title'>Valores corporativos</h2>
              <ul className='about-values'>
                {VALUES.map(({ icon: IconComponent, label }) => (
                  <li key={label}>
                    <span className='about-card-icon'>
                      <IconComponent size={20} />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            <div className='about-grid about-grid-2'>
              <AboutCard icon={CheckCircle} title='Política de calidad'>
                Nos comprometemos con la satisfacción de nuestros usuarios, el cumplimiento de los requisitos
                aplicables, la seguridad de la información, la confiabilidad de nuestros procesos y la mejora
                continua.
              </AboutCard>
              <AboutCard icon={Globe} title='Compromiso con la sostenibilidad'>
                Promovemos la digitalización, el aprovechamiento responsable de los recursos y la reducción del
                desperdicio, contribuyendo al desarrollo económico, social y ambiental de un ecosistema de salud
                sostenible.
              </AboutCard>
            </div>
          </div>
        </Container>
      </section>
    </Layout6>
  );
}
