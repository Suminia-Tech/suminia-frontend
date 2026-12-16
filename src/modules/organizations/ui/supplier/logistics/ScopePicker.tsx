'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, Plus, X } from 'react-feather';

import { citiesOf } from '@/shared/lib/colombia';
import { CitySelect, DepartmentSelect } from '@/shared/ui';

import {
  GENERAL_SCOPE,
  groupSize,
  sameScope,
  scopeKind,
  scopeLabel,
  type ScopeKind,
} from '../../../lib/logistics';
import type { DestinationGroup, Scope } from '../../../model/logistics.types';

/* Elegir el destino de una regla: un grupo de destinos, un departamento o un
   municipio, siempre de la lista del DANE o de los grupos del proveedor.

   El tipo se elige primero y se guarda aqui: un municipio a medio elegir
   —el departamento si, el municipio aun no— no puede subir como regla del
   departamento entero. Hasta completarlo, la regla queda sin destino. */

const KIND_LABEL: Record<ScopeKind, string> = {
  group: 'Grupo de destinos',
  department: 'Departamento',
  city: 'Municipio',
};

interface ScopePickerProps {
  id: string;
  value: Scope;
  groups: DestinationGroup[];
  onChange: (scope: Scope) => void;
}

export const ScopePicker = ({ id, value, groups, onChange }: ScopePickerProps) => {
  const [kind, setKind] = useState<ScopeKind>(
    () => scopeKind(value) ?? (groups.length ? 'group' : 'city'),
  );
  const [departamento, setDepartamento] = useState(value.department ?? '');

  const elegirTipo = (next: ScopeKind) => {
    setKind(next);
    setDepartamento('');
    onChange(GENERAL_SCOPE);
  };

  return (
    <div className='scope-picker'>
      <select
        id={id}
        className='form-control'
        aria-label='Tipo de destino'
        value={kind}
        onChange={(event) => elegirTipo(event.target.value as ScopeKind)}
      >
        {(Object.keys(KIND_LABEL) as ScopeKind[]).map((k) => (
          <option key={k} value={k} disabled={k === 'group' && groups.length === 0}>
            {KIND_LABEL[k]}
          </option>
        ))}
      </select>

      {kind === 'group' && (
        <select
          className='form-control'
          aria-label='Grupo de destinos'
          value={value.groupId ?? ''}
          onChange={(event) =>
            onChange(
              event.target.value
                ? { department: null, city: null, groupId: event.target.value }
                : GENERAL_SCOPE,
            )
          }
        >
          <option value=''>Selecciona un grupo</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name} ({groupSize(g, citiesOf)} destinos)
            </option>
          ))}
        </select>
      )}

      {kind !== 'group' && (
        <DepartmentSelect
          aria-label='Departamento'
          placeholder='Selecciona un departamento'
          value={departamento}
          onChange={(department) => {
            setDepartamento(department);
            onChange(
              kind === 'department' && department
                ? { department, city: null, groupId: null }
                : GENERAL_SCOPE,
            );
          }}
        />
      )}

      {kind === 'city' && (
        <CitySelect
          aria-label='Municipio'
          placeholder='Selecciona un municipio'
          department={departamento}
          value={value.city ?? ''}
          onChange={(city) =>
            onChange(
              city ? { department: departamento, city, groupId: null } : GENERAL_SCOPE,
            )
          }
        />
      )}
    </div>
  );
};

/* Varios destinos a la vez —los cubiertos, los de entrega el mismo dia—
   como etiquetas que se quitan de un clic. Los grupos que aun no estan
   elegidos se ofrecen debajo, para añadirlos con un clic. */

interface ScopeListPickerProps {
  id: string;
  label: string;
  help?: string;
  values: Scope[];
  groups: DestinationGroup[];
  onChange: (values: Scope[]) => void;
  error?: string | null;
  /** "Ver grupos": en la misma pantalla, la funcion que baja hasta ellos;
      en otra, el enlace a la seccion de Cobertura. */
  onViewGroups?: () => void;
  viewGroupsHref?: string;
}

export const ScopeListPicker = ({
  id,
  label,
  help,
  values,
  groups,
  onChange,
  error,
  onViewGroups,
  viewGroupsHref,
}: ScopeListPickerProps) => {
  const [nuevo, setNuevo] = useState<Scope>(GENERAL_SCOPE);
  /* Cambiar la key reinicia el selector despues de añadir. */
  const [vuelta, setVuelta] = useState(0);
  /* La fila para elegir un destino queda oculta hasta pulsar "Nuevo grupo". */
  const [agregando, setAgregando] = useState(false);
  const completo = Boolean(nuevo.groupId || nuevo.department);
  const repetido = values.some((v) => sameScope(v, nuevo));
  const gruposLibres = groups.filter((g) => !values.some((v) => v.groupId === g.id));

  const anadir = (scope: Scope) => {
    if (values.some((v) => sameScope(v, scope))) return;
    onChange([...values, scope]);
  };

  return (
    <div className='place-picker'>
      <span className='form-label d-block'>{label}</span>
      {help && <small className='font-light d-block'>{help}</small>}

      {values.length > 0 && (
        <div className='place-picker-list'>
          {values.map((value) => {
            const nombre = scopeLabel(value, groups);
            return (
              <button
                type='button'
                key={`${value.groupId}|${value.department}|${value.city}`}
                className='btn btn-sm btn-with-icon logistics-chip'
                aria-label={`Quitar ${nombre}`}
                title={`${nombre}. Quitar`}
                onClick={() => onChange(values.filter((v) => !sameScope(v, value)))}
              >
                {nombre}
                <X size={14} />
              </button>
            );
          })}
        </div>
      )}

      <div className='scope-quick-groups'>
        {/* Titulo arriba y botones debajo, como los destinos elegidos. */}
        <span className='form-label d-block'>Tus grupos</span>
        <div className='place-picker-list'>
          {!agregando && (
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm btn-with-icon'
              onClick={() => setAgregando(true)}
            >
              <Plus size={14} /> Nuevo grupo
            </button>
          )}
          {gruposLibres.map((g) => (
            <button
              type='button'
              key={g.id}
              className='btn btn-outline-secondary btn-sm btn-with-icon'
              onClick={() => anadir({ department: null, city: null, groupId: g.id })}
            >
              <Plus size={14} /> {g.name}
            </button>
          ))}
          {onViewGroups && (
            <button
              type='button'
              className='btn btn-link btn-sm btn-with-icon logistics-view-groups'
              onClick={onViewGroups}
            >
              Ver grupos <ArrowDown size={14} />
            </button>
          )}
          {!onViewGroups && viewGroupsHref && (
            <Link href={viewGroupsHref} className='btn btn-link btn-sm btn-with-icon logistics-view-groups'>
              Ver grupos <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>

      {agregando && (
        <div className='place-picker-add'>
          <ScopePicker
            key={vuelta}
            id={id}
            value={nuevo}
            groups={groups}
            onChange={setNuevo}
          />
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            disabled={!completo || repetido}
            onClick={() => {
              anadir(nuevo);
              setNuevo(GENERAL_SCOPE);
              setVuelta((n) => n + 1);
              setAgregando(false);
            }}
          >
            <Plus size={15} /> Agregar
          </button>
        </div>
      )}
      {agregando && repetido && <small className='font-light'>Ese destino ya está en la lista.</small>}
      {error && <small className='text-danger d-block'>{error}</small>}
    </div>
  );
};

export default ScopePicker;
