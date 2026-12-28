'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { useGetPublicCategoriesQuery } from '@/modules/products';
import { DEFAULT_CATEGORY_THEME, categoryStyle, categoryThemeBySlug } from '@/shared/config/categoryTheme';
import { SiteIcon } from '@/shared/ui';

/* El desplegable de categorias de la cabecera. Salen de la API: solo las que
   tienen algo publicado, y cada una lleva al catalogo ya filtrado. */
export const CategoriesMenu = ({ onNavigate }: { onNavigate: () => void }) => {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { data } = useGetPublicCategoriesQuery();
  const categories = (data?.data ?? []).filter((category) => category.productCount > 0);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    onNavigate();
  };

  return (
    <div className='site-nav-categories' ref={wrapper}>
      <button
        type='button'
        ref={toggle}
        className='site-nav-link'
        aria-expanded={open}
        aria-controls='site-categories'
        onClick={() => setOpen(!open)}
      >
        <SiteIcon name='menu' />
        Categorías
        <SiteIcon name='chevron' className='site-nav-chevron' />
      </button>
      {open && (
        <div className='site-nav-menu' id='site-categories'>
          {categories.map((category) => {
            const theme = categoryThemeBySlug(category.slug) ?? DEFAULT_CATEGORY_THEME;
            return (
              <Link
                key={category.id}
                href={`/catalog?categoryId=${category.id}`}
                style={categoryStyle(theme)}
                onClick={close}
              >
                <SiteIcon name={theme.icon} />
                {category.name}
              </Link>
            );
          })}
          <Link href='/catalog' className='site-nav-menu-all' onClick={close}>
            Ver catálogo completo
          </Link>
        </div>
      )}
    </div>
  );
};

export default CategoriesMenu;
