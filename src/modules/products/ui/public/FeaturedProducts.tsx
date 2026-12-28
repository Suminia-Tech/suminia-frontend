'use client';

import Link from 'next/link';

import {
  CATEGORY_THEMES,
  DEFAULT_CATEGORY_THEME,
  categoryStyle,
  categoryThemeBySlug,
} from '@/shared/config/categoryTheme';
import { SectionHead, SiteIcon } from '@/shared/ui';

import { useGetPublicCategoriesQuery } from '../../api/productsApi';
import { useCatalogProducts } from '../../hooks/useCatalogProducts';
import type { Product } from '../../model/product.types';
import { Price } from '../common/Price';

/* "Productos destacados" de la portada: los ultimos publicados, con un filtro
   por categoria. No hay a quien pedirle una seleccion curada, y lo reciente al
   menos demuestra que el catalogo esta vivo.

   A quien no puede ver precios se le dice con un candado y "Acceso verificado",
   no con una cifra tapada: el backend no la manda. */

/** Una ficha grande y cuatro pequeñas. */
const HOW_MANY = 5;

const ProductTile = ({ product, slug }: { product: Product; slug: string | undefined }) => {
  const theme = categoryThemeBySlug(slug) ?? DEFAULT_CATEGORY_THEME;
  const image =
    product.images.find((item) => item.isPrimary) ??
    [...product.images].sort((a, b) => a.position - b.position)[0];
  const presentation = product.presentations[0];
  const price = presentation?.price ?? null;

  return (
    <article className='product-tile' style={categoryStyle(theme)}>
      <div className='product-tile-photo'>
        {image ? (
          /* eslint-disable-next-line @next/next/no-img-element --
             las imagenes viven en S3 y next/image exigiria declarar el dominio
             del bucket en la configuracion. */
          <img src={image.url} alt={image.alt ?? ''} loading='lazy' />
        ) : (
          <SiteIcon name={theme.icon} />
        )}
      </div>
      <div className='product-tile-text'>
        <h3>
          {/* El enlace cubre toda la ficha: ver .product-tile a::after. */}
          <Link href={`/catalog/${product.id}`}>{product.name}</Link>
        </h3>
        {presentation && <p>{presentation.name}</p>}
        <div className='product-tile-foot'>
          {price !== null ? (
            <span className='product-tile-price'>
              <Price value={price} currency={presentation?.currency} />
            </span>
          ) : (
            <span className='product-tile-access'>
              <SiteIcon name='lock' />
              Acceso verificado
            </span>
          )}
          <span className='product-tile-go' aria-hidden='true'>
            <SiteIcon name='arrow' />
          </span>
        </div>
      </div>
    </article>
  );
};

export const FeaturedProducts = ({
  category,
  onCategory,
}: {
  category: string | null;
  onCategory: (slug: string | null) => void;
}) => {
  const { data: categoriesData } = useGetPublicCategoriesQuery();
  const categories = categoriesData?.data ?? [];
  const selected = categories.find((item) => item.slug === category);
  const { data, isLoading, isFetching, isError } = useCatalogProducts({
    page: 1,
    limit: HOW_MANY,
    sort: 'createdAt',
    sortDirection: 'desc',
    ...(selected ? { filter: { categoryId: selected.id } } : {}),
  });
  const products = data?.data.data ?? [];
  const slugOf = (id: string) => categories.find((item) => item.id === id)?.slug;

  /* Las seis lineas siempre; las demas categorias del backend, si tienen algo. */
  const extra = categories.filter(
    (item) => item.productCount > 0 && !categoryThemeBySlug(item.slug),
  );
  const catalogHref = selected ? `/catalog?categoryId=${selected.id}` : '/catalog';
  const seeAll = (className: string) => (
    <Link className={`site-btn is-secondary ${className}`} href={catalogHref}>
      Ver catálogo completo <SiteIcon name='arrow' />
    </Link>
  );

  return (
    <>
      <SectionHead
        title='Productos destacados'
        lead='Consulta la ficha de cada producto. Los precios se muestran a las cuentas verificadas.'
      >
        {seeAll('is-desktop-only')}
      </SectionHead>

      <div className='site-filters' role='group' aria-label='Filtrar por categoría'>
        <button
          type='button'
          aria-pressed={category === null}
          style={categoryStyle(DEFAULT_CATEGORY_THEME)}
          onClick={() => onCategory(null)}
        >
          <SiteIcon name='star' />
          Destacados
        </button>
        {CATEGORY_THEMES.map((theme) => (
          <button
            key={theme.key}
            type='button'
            data-category-filter={theme.key}
            aria-pressed={category === theme.slug}
            style={categoryStyle(theme)}
            onClick={() => onCategory(theme.slug)}
          >
            <SiteIcon name={theme.icon} />
            {theme.shortLabel}
          </button>
        ))}
        {extra.map((item) => (
          <button
            key={item.id}
            type='button'
            aria-pressed={category === item.slug}
            style={categoryStyle(DEFAULT_CATEGORY_THEME)}
            onClick={() => onCategory(item.slug)}
          >
            <SiteIcon name={DEFAULT_CATEGORY_THEME.icon} />
            {item.name}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className='product-mosaic is-loading' aria-hidden='true'>
          {Array.from({ length: HOW_MANY }, (_, index) => (
            <span key={index} className='product-tile' />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className='product-mosaic-empty' role='status'>
          {isError
            ? 'No fue posible cargar los productos. Intenta de nuevo en unos minutos.'
            : 'Todavía no hay productos publicados en esta categoría.'}
        </p>
      ) : (
        <div
          key={products[0].id}
          className={`product-mosaic${isFetching ? ' is-updating' : ''}`}
          aria-busy={isFetching}
        >
          {products.map((product) => (
            <ProductTile key={product.id} product={product} slug={slugOf(product.categoryId)} />
          ))}
        </div>
      )}
      {seeAll('is-mobile-only')}
    </>
  );
};

export default FeaturedProducts;
