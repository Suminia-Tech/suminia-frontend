'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { SiteIcon } from '@/shared/ui';

import { useCatalogProducts } from '../../hooks/useCatalogProducts';
import { matchName, nameRank } from '../../lib/searchMatch';
import type { Product } from '../../model/product.types';

/* El buscador de la cabecera, con sugerencias mientras se escribe.

   Las sugerencias salen de la misma consulta que el catalogo, de modo que lo que
   se ve aqui es lo que se encuentra al pulsar Enter. El backend tambien busca en
   la descripcion y la categoria; por eso se ordenan aqui, con las que coinciden
   en el nombre primero. */

const CATALOG = '/catalog';
const MIN_LENGTH = 2;
const SHOWN = 6;
/* Se piden mas de las que se enseñan para poder ordenarlas. */
const REQUESTED = 24;
const LIST_ID = 'site-search-list';

const Suggestion = ({ product, term }: { product: Product; term: string }) => {
  const image =
    product.images.find((item) => item.isPrimary) ??
    [...product.images].sort((a, b) => a.position - b.position)[0];
  const found = matchName(product.name, term);

  return (
    <>
      <span className='site-search-photo'>
        {image ? (
          /* eslint-disable-next-line @next/next/no-img-element --
             las imagenes viven en S3 y next/image exigiria declarar el dominio
             del bucket en la configuracion. */
          <img src={image.url} alt='' />
        ) : (
          <SiteIcon name='box' />
        )}
      </span>
      <span className='site-search-text'>
        <span>
          {found ? (
            <>
              {found.before}
              <mark>{found.match}</mark>
              {found.after}
            </>
          ) : (
            product.name
          )}
        </span>
        <small>{[product.brand, product.categoryName].filter(Boolean).join(' · ')}</small>
      </span>
    </>
  );
};

export const CatalogSearch = () => {
  const router = useRouter();
  const wrapper = useRef<HTMLDivElement>(null);
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const query = term.trim();
  const settled = useDebouncedValue(query, 250);
  const enough = query.length >= MIN_LENGTH;
  const { data, isFetching, isError } = useCatalogProducts(
    { page: 1, limit: REQUESTED, search: settled },
    { skip: !open || settled.length < MIN_LENGTH },
  );

  const waiting = isFetching || settled !== query;
  const products = [...((!isError && data?.data.data) || [])]
    .sort((a, b) => nameRank(a.name, settled) - nameRank(b.name, settled))
    .slice(0, SHOWN);
  const total = data?.data.meta.totalCount ?? 0;
  const visible = open && enough;
  const resultsHref = query ? `${CATALOG}?search=${encodeURIComponent(query)}` : CATALOG;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const chosen = visible ? products[active] : undefined;
    close();
    router.push(chosen ? `${CATALOG}/${chosen.id}` : resultsHref);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && visible) {
      event.preventDefault();
      close();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && enough) {
      event.preventDefault();
      setOpen(true);
      if (products.length === 0) return;
      /* -1 es el propio campo: desde el se entra a la lista y a el se vuelve. */
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const size = products.length + 1;
      setActive(((active + 1 + step + size) % size) - 1);
    }
  };

  return (
    <div
      className='site-search-box'
      ref={wrapper}
      onBlur={(event) => {
        if (event.relatedTarget && !wrapper.current?.contains(event.relatedTarget)) close();
      }}
    >
      {/* `action` y `name` son el respaldo: si el JavaScript no llega a cargar, el
          navegador envia la busqueda al catalogo por su cuenta. */}
      <form className='site-search' role='search' action={CATALOG} onSubmit={submit}>
        <label className='visually-hidden' htmlFor='site-search'>
          Buscar en el catálogo
        </label>
        <input
          id='site-search'
          name='search'
          type='search'
          role='combobox'
          aria-expanded={visible}
          aria-controls={LIST_ID}
          aria-autocomplete='list'
          aria-activedescendant={visible && active >= 0 ? `${LIST_ID}-${active}` : undefined}
          autoComplete='off'
          placeholder='Producto, marca o referencia'
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <button type='submit' aria-label='Buscar'>
          <SiteIcon name='search' />
        </button>
      </form>

      {visible && (
        <div className='site-search-panel'>
          <ul id={LIST_ID} role='listbox' aria-label='Productos sugeridos'>
            {products.map((product, index) => (
              <li
                key={product.id}
                id={`${LIST_ID}-${index}`}
                role='option'
                aria-selected={index === active}
              >
                <Link href={`${CATALOG}/${product.id}`} tabIndex={-1} prefetch={false} onClick={close}>
                  <Suggestion product={product} term={settled} />
                </Link>
              </li>
            ))}
          </ul>
          {products.length === 0 && (
            <p role='status'>
              {isError
                ? 'No se pudieron consultar los productos. Intenta de nuevo.'
                : waiting
                  ? 'Buscando productos'
                  : `No se encontraron productos para «${query}».`}
            </p>
          )}
          {products.length > 0 && (
            <Link className='site-search-all' href={resultsHref} prefetch={false} onClick={close}>
              {total > products.length ? `Ver los ${total} resultados` : 'Ver en el catálogo'}
              <SiteIcon name='arrow' />
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default CatalogSearch;
