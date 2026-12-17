'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Search, X } from 'react-feather';

import { citiesOf } from '@/shared/lib/colombia';
import { CitySelect, DepartmentSelect } from '@/shared/ui';

import {
  freeMunicipalities,
  groupSize,
  isOtherGroup,
  memberLabel,
  newGroupId,
  syncOtherGroup,
} from '../../../lib/logistics';
import type { DestinationGroup, GroupMember } from '../../../model/logistics.types';

/* Los grupos de destinos del proveedor: un nombre y sus municipios o
   departamentos, para configurar tarifas, tiempos y entregas el mismo dia sin
   repetir ciudades. A los tres de Suminia —principales, secundarias y
   terciarias— se les agregan o quitan destinos, pero no se renombran ni se
   eliminan; los propios se editan y se eliminan libremente. */

/* Sin tildes ni mayusculas, para que "jardin" encuentre Jardín. */
const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/* Desde cuantas etiquetas aparece el buscador del grupo. */
const BUSCADOR_DESDE = 12;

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
  const [busqueda, setBusqueda] = useState('');
  const nuevo: GroupMember = { department: departamento, city: ciudad || null };
  const repetido = members.some((m) => mismoMiembro(m, nuevo));
  /* Con muchas etiquetas, un buscador para encontrar la que se quiere
     quitar sin recorrerlas todas. */
  const conBuscador = members.length > BUSCADOR_DESDE;
  const texto = normalizar(busqueda.trim());
  const visibles = texto
    ? members.filter((m) => normalizar(memberLabel(m)).includes(texto))
    : members;

  return (
    <div className='place-picker'>
      {conBuscador && (
        <div className='catalog-search-field place-picker-search'>
          <Search size={15} />
          <input
            className='form-control'
            type='search'
            aria-label='Buscar en este grupo'
            placeholder='Buscar en este grupo, por ejemplo: Pereira'
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
          />
        </div>
      )}
      {conBuscador && texto && visibles.length === 0 && (
        <p className='font-light mt-2 mb-0'>Ningún destino de este grupo coincide con la búsqueda.</p>
      )}
      {visibles.length > 0 && (
        <div className='place-picker-list'>
          {visibles.map((member) => (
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

const MAX_RESULTADOS = 12;

/* "Otros municipios" tiene cerca de mil destinos: no se pintan como
   etiquetas. Se busca el que se quiere quitar —un municipio o un
   departamento entero— y los quitados quedan aparte para volver a
   incluirlos. */
const OtherMunicipalitiesEditor = ({
  group,
  libres,
  onChange,
}: {
  group: DestinationGroup;
  /** Lo que puede estar en Otros: lo que no esta en los otros tres grupos. */
  libres: GroupMember[];
  onChange: (members: GroupMember[]) => void;
}) => {
  const [busqueda, setBusqueda] = useState('');
  const incluidos = new Set(group.members.map((m) => `${m.department}|${m.city}`));
  const porDepartamento = (lista: GroupMember[]) => {
    const mapa = new Map<string, GroupMember[]>();
    for (const m of lista) mapa.set(m.department, [...(mapa.get(m.department) ?? []), m]);
    return mapa;
  };
  const enGrupo = porDepartamento(group.members);
  const quitados = libres.filter((m) => !incluidos.has(`${m.department}|${m.city}`));
  const libresPorDepartamento = porDepartamento(libres);

  const texto = normalizar(busqueda.trim());
  const departamentos = texto
    ? [...enGrupo.keys()].filter((d) => normalizar(d).includes(texto))
    : [];
  const municipios = texto
    ? group.members.filter((m) => normalizar(m.city ?? '').includes(texto))
    : [];
  const resultados = [
    ...departamentos.map((d) => ({ department: d, city: null as string | null })),
    ...municipios,
  ].slice(0, MAX_RESULTADOS);

  const quitar = (r: { department: string; city: string | null }) =>
    onChange(
      group.members.filter((m) =>
        r.city ? !(m.department === r.department && m.city === r.city) : m.department !== r.department,
      ),
    );

  /* Un departamento quitado por completo se muestra como uno solo. */
  const quitadosPorDepartamento = porDepartamento(quitados);
  const etiquetasQuitadas = [...quitadosPorDepartamento.entries()].flatMap(([d, lista]) =>
    lista.length === (libresPorDepartamento.get(d)?.length ?? 0) && lista.length > 1
      ? [{ department: d, city: null as string | null, total: lista.length }]
      : lista.map((m) => ({ ...m, total: 1 })),
  );
  const incluir = (r: { department: string; city: string | null }) =>
    onChange([
      ...group.members,
      ...quitados.filter((m) => m.department === r.department && (!r.city || m.city === r.city)),
    ]);

  return (
    <div className='other-municipalities'>
      <p className='other-municipalities-total'>
        <strong>{group.members.length.toLocaleString('es-CO')}</strong> municipios incluidos
      </p>
      <label className='form-label' htmlFor={`grupo-${group.id}-buscar`}>
        Excluir pueblo, municipio o departamento
      </label>
      {/* El mismo campo con lupa del buscador de medicamentos. */}
      <div className='catalog-search-field'>
        <Search size={15} />
        <input
          id={`grupo-${group.id}-buscar`}
          className='form-control'
          type='search'
          placeholder='Por ejemplo: Jardín o Antioquia'
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>
      {texto && (
        <ul className='other-municipalities-results'>
          {resultados.length === 0 && (
            <li className='font-light'>No hay municipios de este grupo con ese nombre.</li>
          )}
          {resultados.map((r) => (
            <li key={`${r.department}|${r.city ?? ''}`}>
              <span>
                {r.city
                  ? memberLabel(r)
                  : `${r.department} (todo el departamento) · ${enGrupo.get(r.department)?.length ?? 0} municipios`}
              </span>
              <button
                type='button'
                className='btn btn-sm btn-outline-danger'
                onClick={() => quitar(r)}
              >
                Excluir
              </button>
            </li>
          ))}
        </ul>
      )}
      {etiquetasQuitadas.length > 0 && (
        <div className='other-municipalities-removed'>
          <span className='form-label d-block'>Excluidos de este grupo</span>
          <div className='place-picker-list'>
            {etiquetasQuitadas.map((r) => (
              <button
                type='button'
                key={`${r.department}|${r.city ?? ''}`}
                className='btn btn-outline-secondary btn-sm btn-with-icon'
                title='Volver a incluir'
                onClick={() => incluir(r)}
              >
                <Plus size={14} />
                {r.city
                  ? memberLabel(r)
                  : `${r.department} (todo el departamento) · ${r.total} municipios`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface DestinationGroupsEditorProps {
  groups: DestinationGroup[];
  errors: Record<string, string>;
  onChange: (groups: DestinationGroup[]) => void;
}

export const DestinationGroupsEditor = ({
  groups,
  errors,
  onChange,
}: DestinationGroupsEditorProps) => {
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

  /* Cambiar los destinos de un grupo de Suminia mueve los municipios entre
     el y "Otros municipios". */
  const setGroup = (id: string, patch: Partial<DestinationGroup>) =>
    onChange(syncOtherGroup(groups, groups.map((g) => (g.id === id ? { ...g, ...patch } : g))));

  /* Se elimina y ya: la pantalla quita tambien los destinos y las reglas
     que lo usaban. */
  const eliminar = (id: string) => onChange(groups.filter((g) => g.id !== id));

  if (groups.length === 0) {
    return <p className='font-light mb-0'>No hay grupos de destinos.</p>;
  }

  return (
    <>
      {groups.map((group) => {
        const total = groupSize(group, citiesOf);
        const abierto =
          abiertos.has(group.id) || Boolean(errors[group.id]) || group.members.length === 0;
        return (
          <div
            key={group.id}
            id={groupCardId(group.id)}
            className={`logistics-rule logistics-group scroll-anchor${abierto ? ' is-open' : ''}`}
          >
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
            {abierto && group.isDefault && (
              <p className='font-light mb-2'>
                {isOtherGroup(group)
                  ? 'Grupo predeterminado de Suminia con todos los municipios que no están en Ciudades principales, secundarias ni terciarias. Busca un pueblo, municipio o departamento para excluirlo; el grupo no se puede renombrar ni eliminar.'
                  : 'Grupo predeterminado de Suminia. Puedes agregar o quitar destinos; el grupo no se puede renombrar ni eliminar.'}
              </p>
            )}
            {abierto && isOtherGroup(group) && (
              <OtherMunicipalitiesEditor
                group={group}
                libres={freeMunicipalities(groups)}
                onChange={(members) => setGroup(group.id, { members })}
              />
            )}
            {abierto && !isOtherGroup(group) && (
            <div className='form-grid'>
              {!group.isDefault && (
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
              )}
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

/* El ancla de cada tarjeta: "Crear grupo" baja hasta la nueva. */
export const groupCardId = (id: string) => `grupo-${id}`;

/* Un grupo nuevo, vacio, con un nombre que no choque con los demas. */
export const newGroup = (groups: DestinationGroup[]): DestinationGroup => {
  const usados = new Set(groups.map((g) => g.name.trim().toLowerCase()));
  let nombre = 'Nuevo grupo';
  for (let n = 2; usados.has(nombre.toLowerCase()); n += 1) nombre = `Nuevo grupo (${n})`;
  return { id: newGroupId(), name: nombre, isDefault: false, defaultKey: null, members: [] };
};

export default DestinationGroupsEditor;
