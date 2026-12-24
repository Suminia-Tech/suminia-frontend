'use client';

import { useEffect, useState } from 'react';
import { Search, Sliders, X } from 'react-feather';

import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { DepartmentSelect } from '@/shared/ui';

import type { BuyerOrderFilters } from '../../model/ordersListSlice';

/* La busqueda y los filtros de las ordenes de compra del proveedor: por numero
   de orden o producto, por fecha de emision y por departamento de destino.
   El mismo dibujo que la barra de "Mis pedidos" del comprador. */

interface SupplierOrdersToolbarProps {
  filtros: BuyerOrderFilters;
  onChange: (cambio: Partial<BuyerOrderFilters>) => void;
}

export const SupplierOrdersToolbar = ({ filtros, onChange }: SupplierOrdersToolbarProps) => {
  const activos = (filtros.from ? 1 : 0) + (filtros.to ? 1 : 0) + (filtros.department ? 1 : 0);
  const [panelAbierto, setPanelAbierto] = useState(activos > 0);

  /* El texto se escribe en local y se aplica al dejar de teclear. Solo cuando
     el retraso ya alcanzo lo escrito: si no, al limpiar, el valor viejo que
     todavia sale del retraso volveria a ponerse. */
  const [texto, setTexto] = useState(filtros.search);
  const buscado = useDebouncedValue(texto.trim(), 400);
  const asentado = buscado === texto.trim();
  useEffect(() => {
    if (asentado && buscado !== filtros.search) onChange({ search: buscado });
  }, [asentado, buscado, filtros.search, onChange]);

  return (
    <>
      <div className='buyer-orders-toolbar'>
        <div className='buyer-orders-search'>
          <Search size={16} />
          <input
            type='search'
            className='form-control'
            placeholder='Buscar por número de orden de compra o producto'
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            aria-label='Buscar órdenes de compra'
          />
        </div>
        <button
          type='button'
          className={`buyer-orders-filters-toggle${panelAbierto ? ' is-open' : ''}`}
          onClick={() => setPanelAbierto(!panelAbierto)}
          aria-expanded={panelAbierto}
        >
          <Sliders size={15} />
          Filtros
          {activos > 0 && <span className='buyer-orders-count'>{activos}</span>}
        </button>
      </div>

      {panelAbierto && (
        <div className='buyer-orders-filters'>
          <div>
            <label className='form-label' htmlFor='ordenes-desde'>
              Emitida desde
            </label>
            <input
              id='ordenes-desde'
              type='date'
              className='form-control'
              value={filtros.from}
              max={filtros.to || undefined}
              onChange={(event) => onChange({ from: event.target.value })}
            />
          </div>
          <div>
            <label className='form-label' htmlFor='ordenes-hasta'>
              Emitida hasta
            </label>
            <input
              id='ordenes-hasta'
              type='date'
              className='form-control'
              value={filtros.to}
              min={filtros.from || undefined}
              onChange={(event) => onChange({ to: event.target.value })}
            />
          </div>
          <div>
            <label className='form-label' htmlFor='ordenes-departamento'>
              Departamento de destino
            </label>
            <DepartmentSelect
              id='ordenes-departamento'
              value={filtros.department}
              onChange={(department) => onChange({ department })}
              placeholder='Todos los departamentos'
            />
          </div>
          {activos > 0 && (
            <button
              type='button'
              className='catalog-filter-more'
              onClick={() => onChange({ from: '', to: '', department: '' })}
            >
              <X size={13} /> Limpiar filtros
            </button>
          )}
        </div>
      )}
    </>
  );
};

export default SupplierOrdersToolbar;
