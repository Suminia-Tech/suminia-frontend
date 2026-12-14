'use client';

import { useState } from 'react';
import { Plus, X } from 'react-feather';

import { CitySelect, DepartmentSelect } from '@/shared/ui';

import type { Place } from '../../model/organization.types';

/* Elegir municipios de la lista del DANE y verlos como etiquetas que se
   quitan de un clic, como las areas propias de los contactos. Hoy elige los
   municipios excluidos de la cobertura. */

/* Las opciones de los desplegables, si no son todos los lugares del pais. */
export interface PlaceOptions {
  departments: readonly string[];
  cities: (department: string) => readonly string[];
}

const mismoLugar = (a: Place, b: Place) => a.department === b.department && a.city === b.city;

interface CityPickerProps {
  id: string;
  label: string;
  help?: string;
  values: Place[];
  onChange: (values: Place[]) => void;
  /* Solo estos lugares, si no son todos los del pais. */
  options?: PlaceOptions;
}

export const CityPicker = ({ id, label, help, values, onChange, options }: CityPickerProps) => {
  const [departamento, setDepartamento] = useState('');
  const [ciudad, setCiudad] = useState('');
  const nuevo = { department: departamento, city: ciudad };
  const repetido = values.some((value) => mismoLugar(value, nuevo));

  const anadir = () => {
    if (!departamento || !ciudad || repetido) return;
    onChange([...values, nuevo]);
    setCiudad('');
  };

  return (
    <div className='place-picker'>
      <span className='form-label d-block'>{label}</span>
      {help && <small className='font-light d-block'>{help}</small>}
      {values.length > 0 && (
        <div className='place-picker-list'>
          {values.map((value) => (
            <button
              type='button'
              key={`${value.department}|${value.city}`}
              className='filter-chip'
              aria-label={`Quitar ${value.city}`}
              title={`${value.city}, ${value.department}. Quitar`}
              onClick={() => onChange(values.filter((item) => !mismoLugar(item, value)))}
            >
              <span>{value.city}</span>
              <X size={13} />
            </button>
          ))}
        </div>
      )}
      <div className='place-picker-add'>
        <DepartmentSelect
          id={id}
          aria-label={`${label}: departamento`}
          placeholder='Departamento'
          options={options?.departments}
          value={departamento}
          onChange={(value) => {
            setDepartamento(value);
            setCiudad('');
          }}
        />
        <CitySelect
          aria-label={`${label}: municipio`}
          placeholder='Selecciona un municipio'
          department={departamento}
          options={options && departamento ? options.cities(departamento) : undefined}
          value={ciudad}
          onChange={setCiudad}
        />
        <button
          type='button'
          className='btn btn-outline-secondary btn-sm btn-with-icon'
          disabled={!departamento || !ciudad || repetido}
          onClick={anadir}
        >
          <Plus size={15} /> Añadir
        </button>
      </div>
    </div>
  );
};
