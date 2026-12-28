'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { CATEGORY_THEMES, categoryStyle } from '@/shared/config/categoryTheme';
import { SITE_PATHS } from '@/shared/config/site';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import { SiteIcon } from '@/shared/ui';

import { useSiteTone } from '../../hooks/useSiteTone';
import { ECOSYSTEM, GUIDES, PROMISES } from '../../lib/content';
import { createHomeJourney } from '../../lib/homeJourney';
import { ComparisonSection } from './ComparisonSection';
import { EcosystemSection } from './EcosystemSection';
import { GuidesSection } from './GuidesSection';
import { VerificationSection } from './VerificationSection';

/* La portada. Aqui estan el orden de las secciones y lo que comparten: que panel
   de categorias esta abierto, por que categoria se filtran los productos y el
   recorrido de los iconos, que las une todas.

   Las categorias, los productos y las noticias son de otros modulos: llegan como
   funciones desde app/, que es quien puede importarlos. */

interface HomePageProps {
  renderCategories: (props: { open: string | null; onOpen: (key: string) => void }) => ReactNode;
  renderProducts: (props: {
    category: string | null;
    onCategory: (slug: string | null) => void;
  }) => ReactNode;
  news: ReactNode;
}

const TITLE = ['Una forma más inteligente', 'de abastecer el sector salud'];

export const HomePage = ({ renderCategories, renderProducts, news }: HomePageProps) => {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [openInitiative, setOpenInitiative] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);

  useSiteTone(root);

  const showCategory = useCallback((key: string) => {
    const theme = CATEGORY_THEMES.find((item) => item.key === key);
    if (!theme) return;
    setCategory(theme.slug);
    document.getElementById('productos')?.scrollIntoView();
  }, []);

  useEffect(() => {
    if (!root.current) return;
    return createHomeJourney({
      root: root.current,
      still: reduced,
      onCategoriesLanded: (landed) =>
        setOpenCategory((open) => (landed ? (open ?? CATEGORY_THEMES[0].key) : null)),
      onEcosystemLanded: (landed) =>
        setOpenInitiative((open) => (landed ? (open ?? ECOSYSTEM[0].id) : null)),
      onCategoryPick: showCategory,
    });
  }, [reduced, showCategory]);

  return (
    <div className='site-ui home-page' ref={root}>
      <canvas className='home-galaxy' data-rings-galaxy aria-hidden='true' />
      <canvas className='home-glow' data-rings-glow aria-hidden='true' />
      <canvas className='home-rings' data-rings-canvas aria-hidden='true' />

      <section className='home-hero site-width' data-tone='light'>
        <div className='home-hero-stage'>
          <div className='home-hero-copy'>
            <h1 aria-label={TITLE.join(' ')} data-rings-text>
              {TITLE.map((line, index) => (
                <span key={line} aria-hidden='true'>
                  <i style={{ animationDelay: `${0.15 + index * 0.09}s` }}>{line}</i>
                </span>
              ))}
            </h1>
            <p data-rings-text>
              Encuentra, compara y adquiere productos para el sector salud con el respaldo de la tecnología
              y la inteligencia artificial.
            </p>
            <div className='site-actions' data-rings-text>
              <Link className='site-btn' href={SITE_PATHS.catalog}>
                Explorar catálogo
              </Link>
              <Link className='site-btn is-secondary' href={SITE_PATHS.about}>
                Conoce Suminia
              </Link>
            </div>
          </div>
          <div
            className='home-hero-rings'
            data-rings-stage
            role='img'
            aria-label='Dos anillos que relacionan las categorías de productos con proveedores e instituciones de salud'
          />
        </div>
        <ul className='home-promises' data-rings-promises>
          {PROMISES.map((promise) => (
            <li key={promise.text}>
              <SiteIcon name={promise.icon} />
              {promise.text}
            </li>
          ))}
        </ul>
      </section>

      {/* Los iconos que viajan. Son copias: el original se queda en su sitio y
          aparece cuando la copia llega. */}
      <div className='journey-layer' aria-hidden='true'>
        {CATEGORY_THEMES.map((theme) => (
          <span key={theme.key} className='site-chip journey-chip' data-journey-chip style={categoryStyle(theme)}>
            <SiteIcon name={theme.icon} />
          </span>
        ))}
      </div>
      {CATEGORY_THEMES.map((theme) => (
        <span
          key={theme.key}
          className='site-chip hop-chip is-filter'
          data-hop-chip='filters'
          data-color={theme.color}
          style={categoryStyle(theme)}
          aria-hidden='true'
        >
          <SiteIcon name={theme.icon} />
        </span>
      ))}
      {ECOSYSTEM.map((item) => (
        <span
          key={item.id}
          className='site-chip hop-chip is-initiative'
          data-hop-chip='ecosystem'
          data-color={item.color}
          style={categoryStyle({ color: item.color, tint: item.color })}
          aria-hidden='true'
        >
          <SiteIcon name={item.icon} />
        </span>
      ))}

      <section className='site-section site-width' data-tone='light'>
        {renderCategories({ open: openCategory, onOpen: setOpenCategory })}
      </section>

      <section className='site-section site-width' id='productos' data-tone='light'>
        {renderProducts({ category, onCategory: setCategory })}
      </section>

      <ComparisonSection />
      <VerificationSection />
      <GuidesSection />

      <EcosystemSection open={openInitiative} onOpen={setOpenInitiative} />

      <section className='site-section site-width' data-tone='light'>
        {news}
      </section>

      <section className='home-closing site-width' data-tone='light'>
        {/* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada, de fondo */}
        <img src='/assets/images/site/warehouse-worker.webp' alt='' loading='lazy' />
        <div>
          <h2>Haz que más compradores encuentren tus productos</h2>
          <p>Presenta tu portafolio a instituciones y profesionales de la salud.</p>
          <Link className='site-btn' href={GUIDES.supplier.href} scroll={false}>
            Quiero ser proveedor <SiteIcon name='arrow' />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
