'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Search, X } from 'react-feather';

import { COLOMBIA, citiesOf } from '@/shared/lib/colombia';

import { groupSize, memberLabel, newGroupId } from '../../../lib/logistics';
import type { DestinationGroup, GroupMember } from '../../../model/logistics.types';

/* Los grupos de destinos del proveedor: un nombre y sus municipios o
   departamentos, para configurar tarifas, tiempos y entregas el mismo dia sin
   repetir ciudades. Al de Suminia —Departamentos— se le agregan o quitan
   destinos, pero no se renombra ni se elimina; los propios, incluidos los
   cuatro de ciudades con que arranca cada proveedor, se editan y se eliminan
   libremente. */

/* Sin tildes ni mayusculas, para que "jardin" encuentre Jardín. */
const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const mismoMiembro = (a: GroupMember, b: GroupMember) =>
  a.department === b.department && (a.city ?? '') === (b.city ?? '');

/* El catalogo para buscar: los 33 departamentos y los 1.122 municipios. */
const CATALOGO: { member: GroupMember; clave: string }[] = COLOMBIA.flatMap((d) => [
  { member: { department: d.department, city: null }, clave: normalizar(d.department) },
  ...d.cities.map((city) => ({
    member: { department: d.department, city },
    clave: normalizar(city),
  })),
]);

const MAX_RESULTADOS = 12;

/* Hasta cuantos destinos se muestran como etiquetas. */
const MAX_ETIQUETAS = 100;

/* El grupo de Suminia, distinto de este, que ya tiene ese destino: el municipio en si, su departamento entero o, si se busca un
   departamento, alguno de sus municipios. */
const grupoQueLoTiene = (
  destino: GroupMember,
  propio: DestinationGroup,
  groups: DestinationGroup[],
) =>
  propio.isDefault
    ? groups.find(
        (g) =>
          g.id !== propio.id &&
          g.isDefault &&
          g.members.some(
            (m) =>
              m.department === destino.department &&
              (!m.city || !destino.city || m.city === destino.city),
          ),
      )
    : undefined;

/* Las etiquetas del grupo y, encima, un buscador sobre todo el pais para
   agregar o quitar un pueblo, municipio o departamento. En los grupos de
   Suminia un destino no puede estar en dos a la vez: si ya esta en otro, se
   dice en cual para quitarlo de alli primero. Un grupo con mas de cien
   destinos no se pinta como etiquetas, que serian un muro: se edita con el
   buscador, que dice de cada destino si esta y deja quitarlo o agregarlo. */
const MembersPicker = ({
  id,
  group,
  groups,
  onChange,
}: {
  id: string;
  group: DestinationGroup;
  groups: DestinationGroup[];
  onChange: (members: GroupMember[]) => void;
}) => {
  const members = group.members;
  const [busqueda, setBusqueda] = useState('');
  const texto = normalizar(busqueda.trim());
  const resultados =
    texto.length < 2
      ? []
      : CATALOGO.filter((c) => c.clave.includes(texto))
          .sort((a, b) => Number(!a.clave.startsWith(texto)) - Number(!b.clave.startsWith(texto)))
          .slice(0, MAX_RESULTADOS)
          .map((c) => c.member);

  const incluido = (destino: GroupMember) =>
    members.some(
      (m) =>
        m.department === destino.department &&
        (destino.city ? m.city === destino.city || !m.city : !m.city),
    );
  const porDepartamento = (destino: GroupMember) =>
    !destino.city && members.some((m) => m.department === destino.department && !m.city);

  const quitar = (destino: GroupMember) =>
    onChange(
      destino.city && !porDepartamento({ ...destino, city: null })
        ? members.filter((m) => !mismoMiembro(m, destino))
        : members.filter((m) => m.department !== destino.department),
    );
  /* Un departamento entero reemplaza a sus municipios sueltos. */
  const agregar = (destino: GroupMember) =>
    onChange(
      destino.city
        ? [...members, destino]
        : [...members.filter((m) => m.department !== destino.department), destino],
    );

  return (
    <div className='place-picker'>
      <label className='form-label' htmlFor={id}>
        Agregar o quitar pueblo, municipio o departamento
      </label>
      <div className='catalog-search-field place-picker-search'>
        <Search size={15} />
        <input
          id={id}
          className='form-control'
          type='search'
          placeholder='Por ejemplo: Pereira o Risaralda'
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
      </div>
      {texto.length >= 2 && (
        <ul className='destination-search-results'>
          {resultados.length === 0 && (
            <li className='font-light'>Ningún pueblo, municipio o departamento coincide.</li>
          )}
          {resultados.map((destino) => {
            const etiqueta = destino.city
              ? memberLabel(destino)
              : `${destino.department} (todo el departamento)`;
            const otro = incluido(destino) ? undefined : grupoQueLoTiene(destino, group, groups);
            return (
              <li key={`${destino.department}|${destino.city ?? ''}`}>
                <span>
                  {etiqueta}
                  {otro && (
                    <small className='d-block text-danger'>
                      Está en {otro.name}. Quítalo de ese grupo para agregarlo aquí.
                    </small>
                  )}
                </span>
                {incluido(destino) ? (
                  destino.city && porDepartamento({ ...destino, city: null }) ? (
                    <small className='font-light'>Incluido con todo el departamento</small>
                  ) : (
                    <button
                      type='button'
                      className='btn btn-sm btn-outline-danger'
                      onClick={() => quitar(destino)}
                    >
                      Quitar
                    </button>
                  )
                ) : (
                  !otro && (
                    <button
                      type='button'
                      className='btn btn-outline-secondary btn-sm btn-with-icon'
                      onClick={() => agregar(destino)}
                    >
                      <Plus size={14} /> Agregar
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
      {members.length > MAX_ETIQUETAS && (
        <small className='font-light d-block mt-2'>
          Busca un destino para agregarlo o quitarlo del grupo.
        </small>
      )}
      {members.length > 0 && members.length <= MAX_ETIQUETAS && (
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

  const setGroup = (id: string, patch: Partial<DestinationGroup>) =>
    onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));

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
                Grupo predeterminado de Suminia. Puedes agregar o quitar destinos; el grupo no
                se puede renombrar ni eliminar.
              </p>
            )}
            {abierto && (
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
                <MembersPicker
                  id={`grupo-${group.id}-destino`}
                  group={group}
                  groups={groups}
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
