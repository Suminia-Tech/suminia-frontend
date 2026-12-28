'use client';

import Link from 'next/link';

import { CATEGORY_THEMES, categoryStyle, type CategoryTheme } from '@/shared/config/categoryTheme';
import { ExpandingPanels, SectionHead, SiteIcon } from '@/shared/ui';

import { useGetPublicCategoriesQuery } from '../../api/productsApi';
import { useCatalogProducts } from '../../hooks/useCatalogProducts';
import type { ProductCategory } from '../../model/product.types';

/* "Explora por categoría" en la portada: seis paneles, y se abre uno a la vez.

   El nombre, la descripcion y el enlace salen de la categoria del backend; el
   color, el icono y la foto, de categoryTheme. Mientras la API no responde se
   pintan con el respaldo, para que los iconos que bajan de los anillos tengan
   donde llegar. */

/* Tres productos de muestra, los ultimos publicados. Se piden al abrir el panel
   y no los seis a la vez. */
const Examples = ({ categoryId }: { categoryId: string }) => {
  const { currentData } = useCatalogProducts({
    page: 1,
    limit: 3,
    sort: 'createdAt',
    sortDirection: 'desc',
    filter: { categoryId },
  });
  const products = currentData?.data.data ?? [];

  if (products.length === 0) return null;
  return (
    <ul>
      {products.map((product) => (
        <li key={product.id}>{product.name}</li>
      ))}
    </ul>
  );
};

const panelContent = (theme: CategoryTheme, category: ProductCategory | undefined, open: boolean) => (
  <>
    <h3>{category?.name ?? theme.label}</h3>
    <p>{(category?.description || theme.description).replace(/\.$/, '')}.</p>
    {category && open && <Examples categoryId={category.id} />}
    <Link className='site-btn' href={category ? `/catalog?categoryId=${category.id}` : '/catalog'}>
      Ver productos <SiteIcon name='arrow' />
    </Link>
  </>
);

export const CategoryPanels = ({
  open,
  onOpen,
}: {
  open: string | null;
  onOpen: (key: string) => void;
}) => {
  const { data } = useGetPublicCategoriesQuery();
  const categories = data?.data ?? [];

  return (
    <>
      <SectionHead
        title='Explora por categoría'
        lead='Líneas de abastecimiento para instituciones y profesionales de la salud.'
      />
      <ExpandingPanels
        marker='category'
        journey='categories'
        open={open}
        onOpen={onOpen}
        panels={CATEGORY_THEMES.map((theme) => {
          const category = categories.find((item) => item.slug === theme.slug);
          return {
            id: theme.key,
            icon: theme.icon,
            label: category?.name ?? theme.label,
            style: categoryStyle(theme),
            art: (
              /* eslint-disable-next-line @next/next/no-img-element -- foto ya optimizada */
              <img className='site-panel-photo' src={theme.image} alt='' loading='lazy' />
            ),
            content: panelContent(theme, category, open === theme.key),
          };
        })}
      />
    </>
  );
};

export default CategoryPanels;
