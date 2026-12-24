'use client';

import { useState } from 'react';
import { Plus, X } from 'react-feather';

import { CitySelect, DepartmentSelect } from '@/shared/ui';

import type { Place } from '../../model/organization.types';

/* Elegir municipios de la lista del DANE y verlos como etiquetas que se
   quitan de un clic, como las areas propias de los contactos. Hoy elige los
   destinos excluidos de la cobertura, donde tambien se puede excluir un
   departamento entero: sin municipio, es todo el departamento. */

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
  /* Permite añadir el departamento sin elegir municipio. */
  allowWholeDepartment?: boolean;
}

const etiqueta = (place: Place) => place.city || `${place.department} (todo el departamento)`;

export const CityPicker = ({
  id,
  label,
  help,
  values,
  onChange,
  options,
  allowWholeDepartment = false,
}: CityPickerProps) => {
  const [departamento, setDepartamento] = useState('');
  const [ciudad, setCiudad] = useState('');
  const nuevo = { department: departamento, city: ciudad };
  /* Repetido, o ya cubierto porque su departamento entero esta en la lista. */
  const repetido = values.some(
    (value) => mismoLugar(value, nuevo) || (!value.city && value.department === departamento),
  );
  const completo = Boolean(departamento && (ciudad || allowWholeDepartment));

  const anadir = () => {
    if (!completo || repetido) return;
    /* El departamento entero reemplaza a sus municipios ya elegidos. */
    const resto = ciudad ? values : values.filter((value) => value.department !== departamento);
    onChange([...resto, nuevo]);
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
              aria-label={`Quitar ${etiqueta(value)}`}
              title={`${value.city ? `${value.city}, ` : ''}${value.department}. Quitar`}
              onClick={() => onChange(values.filter((item) => !mismoLugar(item, value)))}
            >
              <span>{etiqueta(value)}</span>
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
          placeholder={allowWholeDepartment ? 'Todo el departamento' : 'Selecciona un municipio'}
          department={departamento}
          options={options && departamento ? options.cities(departamento) : undefined}
          value={ciudad}
          onChange={setCiudad}
        />
        <button
          type='button'
          className='btn btn-outline-secondary btn-sm btn-with-icon'
          disabled={!completo || repetido}
          onClick={anadir}
        >
          <Plus size={15} /> Añadir
        </button>
      </div>
    </div>
  );
};
