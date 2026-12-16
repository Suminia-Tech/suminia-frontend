'use client';

import { useState } from 'react';
import { Plus, X } from 'react-feather';

import { citiesOf } from '@/shared/lib/colombia';
import { CitySelect, DepartmentSelect } from '@/shared/ui';

import {
  GROUP_TEMPLATES,
  groupSize,
  memberLabel,
  newGroupId,
} from '../../../lib/logistics';
import type { DestinationGroup, GroupMember } from '../../../model/logistics.types';

/* Los grupos de destinos del proveedor: un nombre y sus municipios o
   departamentos. Se usan en las cuatro pantallas para no repetir ciudades en
   cada regla.

   Se puede partir de una plantilla de Suminia —ciudades principales,
   capitales, Eje Cafetero— y ajustarla: el grupo queda como del proveedor.
   Un grupo que usan otras reglas no se elimina: el boton explica donde se
   usa. */

const MAX_GROUPS = 50;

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
              className='filter-chip'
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
  const setGroup = (id: string, patch: Partial<DestinationGroup>) =>
    onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));

  /* Con el nombre libre: "Eje Cafetero (2)" si ya hay uno. */
  const nombreLibre = (base: string) => {
    const usados = new Set(groups.map((g) => g.name.trim().toLowerCase()));
    if (!usados.has(base.toLowerCase())) return base;
    let n = 2;
    while (usados.has(`${base} (${n})`.toLowerCase())) n += 1;
    return `${base} (${n})`;
  };

  const usarPlantilla = (indice: number) => {
    const plantilla = GROUP_TEMPLATES[indice];
    onChange([
      ...groups,
      { id: newGroupId(), name: nombreLibre(plantilla.name), members: plantilla.members },
    ]);
  };

  return (
    <>
      {groups.length === 0 && (
        <p className='font-light form-grid-full mb-0'>
          Aún no tienes grupos. Crea uno o parte de un grupo predefinido.
        </p>
      )}

      {groups.map((group) => {
        const usos = usage(group.id);
        const enUso = usos.length > 0;
        return (
          <fieldset key={group.id} className='form-grid-full contact-area'>
            <div className='contact-area-head'>
              <span className='form-group-title'>
                {group.name.trim() || 'Grupo sin nombre'}{' '}
                <span className='font-light'>
                  · {groupSize(group, citiesOf)}{' '}
                  {groupSize(group, citiesOf) === 1 ? 'destino' : 'destinos'}
                </span>
              </span>
              <button
                type='button'
                className='btn btn-outline-secondary btn-sm'
                aria-label={`Eliminar el grupo ${group.name}`}
                title={
                  enUso
                    ? `Lo usan ${usos.join(' y ')}. Cambia primero esas reglas.`
                    : 'Eliminar grupo'
                }
                disabled={enUso}
                onClick={() => onChange(groups.filter((g) => g.id !== group.id))}
              >
                <X size={15} />
              </button>
            </div>
            <div className='form-grid'>
              <div>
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
                <span className='form-label d-block'>Destinos del grupo</span>
                <MembersPicker
                  id={`grupo-${group.id}-destino`}
                  members={group.members}
                  onChange={(members) => setGroup(group.id, { members })}
                />
              </div>
            </div>
            {enUso && (
              <small className='font-light d-block'>
                En uso en {usos.join(' y ')}.
              </small>
            )}
            {errors[group.id] && <small className='text-danger d-block'>{errors[group.id]}</small>}
          </fieldset>
        );
      })}

      {groups.length < MAX_GROUPS && (
        <div className='form-grid-full logistics-group-actions'>
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() =>
              onChange([
                ...groups,
                { id: newGroupId(), name: nombreLibre('Nuevo grupo'), members: [] },
              ])
            }
          >
            <Plus size={15} /> Crear grupo
          </button>
          <select
            className='form-control'
            aria-label='Usar un grupo predefinido'
            value=''
            onChange={(event) => {
              if (event.target.value !== '') usarPlantilla(Number(event.target.value));
            }}
          >
            <option value=''>Usar un grupo predefinido por Suminia</option>
            {GROUP_TEMPLATES.map((plantilla, indice) => (
              <option key={plantilla.name} value={indice}>
                {plantilla.name}: {plantilla.description}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
};

export default DestinationGroupsEditor;
