'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, X } from 'react-feather';

import { citiesOf } from '@/shared/lib/colombia';
import { CitySelect, DepartmentSelect } from '@/shared/ui';

import { groupSize, memberLabel, newGroupId } from '../../../lib/logistics';
import type { DestinationGroup, GroupMember } from '../../../model/logistics.types';

/* Los grupos de destinos del proveedor: un nombre y sus municipios o
   departamentos, para configurar tarifas, tiempos y entregas el mismo dia sin
   repetir ciudades. Los tres de Suminia —principales, secundarias y
   terciarias— se ven pero no se modifican ni se eliminan; los propios se
   editan libremente. Un grupo que usan otras reglas no se elimina. */

const mismoMiembro = (a: GroupMember, b: GroupMember) =>
  a.department === b.department && (a.city ?? '') === (b.city ?? '');

const MembersPicker = ({
  id,
  members,
  onChange,
}: {
  id: string;
  members: GroupMember[];
  onChange: (members: GroupMember[]) => void;
}) => {
  const [departamento, setDepartamento] = useState('');
  const [ciudad, setCiudad] = useState('');
  const nuevo: GroupMember = { department: departamento, city: ciudad || null };
  const repetido = members.some((m) => mismoMiembro(m, nuevo));

  return (
    <div className='place-picker'>
      {members.length > 0 && (
        <div className='place-picker-list'>
          {members.map((member) => (
            <button
              type='button'
              key={`${member.department}|${member.city ?? ''}`}
              className='filter-chip is-selected'
              aria-label={`Quitar ${memberLabel(member)}`}
              title={`${memberLabel(member)}. Quitar`}
              onClick={() => onChange(members.filter((m) => !mismoMiembro(m, member)))}
            >
              <span>{memberLabel(member)}</span>
              <X size={13} />
            </button>
          ))}
        </div>
      )}
      <div className='place-picker-add'>
        <DepartmentSelect
          id={id}
          aria-label='Departamento'
          placeholder='Departamento'
          value={departamento}
          onChange={(value) => {
            setDepartamento(value);
            setCiudad('');
          }}
        />
        {/* Vacio es el departamento entero: la opcion vacia lo dice. */}
        <CitySelect
          aria-label='Municipio'
          placeholder='Todo el departamento'
          department={departamento}
          value={ciudad}
          onChange={setCiudad}
        />
        <button
          type='button'
          className='btn btn-outline-secondary btn-sm btn-with-icon'
          disabled={!departamento || repetido}
          onClick={() => {
            onChange([...members, nuevo]);
            setCiudad('');
          }}
        >
          <Plus size={15} /> Agregar
        </button>
      </div>
    </div>
  );
};

interface DestinationGroupsEditorProps {
  groups: DestinationGroup[];
  errors: Record<string, string>;
  /** Donde se usa cada grupo; vacio si se puede eliminar. */
  usage: (groupId: string) => string[];
  onChange: (groups: DestinationGroup[]) => void;
}

export const DestinationGroupsEditor = ({
  groups,
  errors,
  usage,
  onChange,
}: DestinationGroupsEditorProps) => {
  /* El grupo que se intento eliminar estando en uso. */
  const [bloqueado, setBloqueado] = useState<string | null>(null);
  /* Cada tarjeta va contraida: nombre y numero de destinos. Se abre al
     pulsarla, y sola si es nueva (sin destinos) o tiene un error. */
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set());
  const alternar = (id: string) =>
    setAbiertos((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  const setGroup = (id: string, patch: Partial<DestinationGroup>) =>
    onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));

  const eliminar = (id: string) => {
    if (usage(id).length > 0) {
      setBloqueado(id);
      return;
    }
    setBloqueado(null);
    onChange(groups.filter((g) => g.id !== id));
  };

  if (groups.length === 0) {
    return <p className='font-light mb-0'>No hay grupos de destinos.</p>;
  }

  return (
    <>
      {groups.map((group) => {
        const total = groupSize(group, citiesOf);
        const abierto =
          abiertos.has(group.id) ||
          (!group.isDefault && (Boolean(errors[group.id]) || group.members.length === 0));
        return (
          <div key={group.id} className={`logistics-rule logistics-group${abierto ? ' is-open' : ''}`}>
            <div className='logistics-rule-head'>
              <button
                type='button'
                className='logistics-group-toggle'
                aria-expanded={abierto}
                onClick={() => alternar(group.id)}
              >
                {abierto ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                <strong>{group.name.trim() || 'Grupo sin nombre'}</strong>
                <span className='font-light'>
                  · {total} {total === 1 ? 'destino' : 'destinos'}
                </span>
                {group.isDefault && (
                  <span className='document-state is-muted'>Predeterminado</span>
                )}
              </button>
              {!group.isDefault && (
                <button
                  type='button'
                  className='btn btn-sm btn-outline-danger'
                  onClick={() => eliminar(group.id)}
                >
                  Eliminar
                </button>
              )}
            </div>
            {bloqueado === group.id && (
              <p className='text-danger mb-2' role='alert'>
                Primero elimina las reglas que utilizan este grupo. Lo usan{' '}
                {usage(group.id).join(' y ')}.
              </p>
            )}
            {abierto && group.isDefault && (
              <>
                <p className='font-light mb-2'>
                  Grupo predeterminado de Suminia. No se puede modificar ni eliminar; si
                  requieres otra combinación de destinos, crea un grupo propio.
                </p>
                <ul className='logistics-group-members'>
                  {group.members.map((member) => (
                    <li key={`${member.department}|${member.city ?? ''}`}>
                      {memberLabel(member)}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {abierto && !group.isDefault && (
            <div className='form-grid'>
              <div className='form-grid-full'>
                <label className='form-label' htmlFor={`grupo-${group.id}-nombre`}>
                  Nombre del grupo
                </label>
                <input
                  id={`grupo-${group.id}-nombre`}
                  className='form-control'
                  maxLength={80}
                  value={group.name}
                  onChange={(event) => setGroup(group.id, { name: event.target.value })}
                />
              </div>
              <div className='form-grid-full'>
                <span className='form-label d-block'>Municipios o departamentos</span>
                <MembersPicker
                  id={`grupo-${group.id}-destino`}
                  members={group.members}
                  onChange={(members) => setGroup(group.id, { members })}
                />
                <small className='font-light d-block mt-2'>
                  {total} {total === 1 ? 'destino seleccionado' : 'destinos seleccionados'}
                </small>
              </div>
            </div>
            )}
            {errors[group.id] && <small className='text-danger d-block mt-2'>{errors[group.id]}</small>}
          </div>
        );
      })}
    </>
  );
};

/* Un grupo nuevo, vacio, con un nombre que no choque con los demas. */
export const newGroup = (groups: DestinationGroup[]): DestinationGroup => {
  const usados = new Set(groups.map((g) => g.name.trim().toLowerCase()));
  let nombre = 'Nuevo grupo';
  for (let n = 2; usados.has(nombre.toLowerCase()); n += 1) nombre = `Nuevo grupo (${n})`;
  return { id: newGroupId(), name: nombre, isDefault: false, members: [] };
};

export default DestinationGroupsEditor;
