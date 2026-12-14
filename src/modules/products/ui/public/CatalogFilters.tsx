'use client';

import { useState } from 'react';

import { X } from 'react-feather';

import { useGetCatalogFacetsQuery, useGetPublicCategoriesQuery } from '../../api/productsApi';

/* El panel de filtros del catalogo, como en cualquier tienda: categoria, tipo
   de envio, tiempo de entrega, marca y fabricante. Sin la clasificacion
   sanitaria: es del INVIMA y no de quien compra, y la misma jeringa puede ser
   insumo para un proveedor y dispositivo para otro. La categoria comercial es
   la que ordena el catalogo. El destino no esta aqui: se elige en la
   cabecera, "Entregar en".

   Pensado para quien abastece una institucion: llega sabiendo que linea de
   producto necesita —un tipo, una categoria— y a menudo con una marca o un
   fabricante ya aprobados por su comite de compras. Filtrar por ellos es mas
   rapido que buscar por nombre.

   Todo vive en la URL: el estado se comparte con un enlace y el boton atras
   deshace un filtro. Este componente solo dice que cambiar. */

export interface CatalogFilterValues {
  categoryId: string;
  type: string;
  brands: string[];
  manufacturers: string[];
  shippingType: string;
  deliveryTime: string;
}

/* Con una sede elegida se evaluan para esa ciudad; sin ella, con las
   condiciones de todo el pais. */
export const SHIPPING_TYPE_OPTIONS = [
  { value: 'FREE', label: 'Envío gratuito' },
  { value: 'FREE_FROM_AMOUNT', label: 'Gratuito desde un monto mínimo' },
  { value: 'PAID', label: 'Envío con costo' },
];

/* Por el plazo maximo, que es el que el comprador tiene que planear. */
export const DELIVERY_TIME_OPTIONS = [
  { value: 'same-day', label: 'Mismo día' },
  { value: '1-2', label: '1 a 2 días hábiles' },
  { value: '3-5', label: '3 a 5 días hábiles' },
  { value: '5+', label: 'Más de 5 días hábiles' },
];

/* Una lista de opciones de las que se elige una, con "todas" al principio. */
const RadioList = ({
  name,
  allLabel,
  options,
  value,
  onSelect,
}: {
  name: string;
  allLabel: string;
  options: { value: string; label: string }[];
  value: string;
  onSelect: (value: string) => void;
}) => (
  <ul className='catalog-filter-options'>
    {[{ value: '', label: allLabel }, ...options].map((option) => {
      const id = `${name}-${option.value || 'todos'}`;
      return (
        <li key={id}>
          <input
            type='radio'
            className='form-check-input'
            id={id}
            name={name}
            checked={value === option.value}
            onChange={() => onSelect(option.value)}
          />
          <label htmlFor={id}>{option.label}</label>
        </li>
      );
    })}
  </ul>
);

/* Las listas largas se abren a demanda: con ochenta marcas el panel dejaria
   los otros filtros fuera de la vista. */
const VISIBLES = 6;

const OptionList = ({
  name,
  options,
  selected,
  onToggle,
}: {
  name: string;
  options: { value: string; count: number }[];
  selected: string[];
  onToggle: (value: string) => void;
}) => {
  const [todas, setTodas] = useState(false);
  const lista = todas ? options : options.slice(0, VISIBLES);

  return (
    <>
      <ul className='catalog-filter-options'>
        {lista.map((option) => {
          const id = `${name}-${option.value}`;
          return (
            <li key={option.value}>
              <input
                type='checkbox'
                className='form-check-input'
                id={id}
                checked={selected.includes(option.value)}
                onChange={() => onToggle(option.value)}
              />
              <label htmlFor={id}>{option.value}</label>
              <span className='catalog-filter-count'>{option.count}</span>
            </li>
          );
        })}
      </ul>
      {options.length > VISIBLES && (
        <button type='button' className='catalog-filter-more' onClick={() => setTodas(!todas)}>
          {todas ? 'Ver menos' : `Ver todas (${options.length})`}
        </button>
      )}
    </>
  );
};

export const CatalogFilters = ({
  values,
  onChange,
  onClear,
  activeCount,
}: {
  values: CatalogFilterValues;
  onChange: (next: Partial<CatalogFilterValues>) => void;
  onClear: () => void;
  activeCount: number;
}) => {
  const { data: categoriesData } = useGetPublicCategoriesQuery();
  const categories = (categoriesData?.data ?? []).filter((c) => c.productCount > 0);
  const { data: facetsData } = useGetCatalogFacetsQuery({
    categoryId: values.categoryId || undefined,
    type: values.type || undefined,
  });
  const facets = facetsData?.data;

  const alterna = (lista: string[], valor: string) =>
    lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];

  return (
    <div className='catalog-filters'>
      <div className='catalog-filters-head'>
        <h3>Filtros</h3>
        {activeCount > 0 && (
          <button type='button' className='catalog-filter-more' onClick={onClear}>
            <X size={13} /> Limpiar filtros
          </button>
        )}
      </div>

      <section className='catalog-filter-group'>
        <h4>Categoría</h4>
        <ul className='catalog-filter-options'>
          <li>
            <input
              type='radio'
              className='form-check-input'
              id='categoria-todas'
              name='categoria'
              checked={!values.categoryId}
              onChange={() => onChange({ categoryId: '' })}
            />
            <label htmlFor='categoria-todas'>Todas las categorías</label>
          </li>
          {categories.map((category) => (
            <li key={category.id}>
              <input
                type='radio'
                className='form-check-input'
                id={`categoria-${category.id}`}
                name='categoria'
                checked={values.categoryId === category.id}
                onChange={() => onChange({ categoryId: category.id })}
              />
              <label htmlFor={`categoria-${category.id}`}>{category.name}</label>
            </li>
          ))}
        </ul>
      </section>

      <section className='catalog-filter-group'>
        <h4>Tipo de envío</h4>
        <RadioList
          name='envio'
          allLabel='Cualquier envío'
          options={SHIPPING_TYPE_OPTIONS}
          value={values.shippingType}
          onSelect={(shippingType) => onChange({ shippingType })}
        />
      </section>

      <section className='catalog-filter-group'>
        <h4>Tiempo de entrega</h4>
        <RadioList
          name='entrega'
          allLabel='Cualquier plazo'
          options={DELIVERY_TIME_OPTIONS}
          value={values.deliveryTime}
          onSelect={(deliveryTime) => onChange({ deliveryTime })}
        />
      </section>

      {facets && facets.brands.length > 0 && (
        <section className='catalog-filter-group'>
          <h4>Marca</h4>
          <OptionList
            name='marca'
            options={facets.brands}
            selected={values.brands}
            onToggle={(valor) => onChange({ brands: alterna(values.brands, valor) })}
          />
        </section>
      )}

      {facets && facets.manufacturers.length > 0 && (
        <section className='catalog-filter-group'>
          <h4>Fabricante</h4>
          <OptionList
            name='fabricante'
            options={facets.manufacturers}
            selected={values.manufacturers}
            onToggle={(valor) =>
              onChange({ manufacturers: alterna(values.manufacturers, valor) })
            }
          />
        </section>
      )}
    </div>
  );
};

export default CatalogFilters;
