'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Plus, X } from 'react-feather';

import { blockPath, scopeLabel } from '../../../lib/logistics';
import type { DestinationGroup, Scope } from '../../../model/logistics.types';
import ScopePicker from './ScopePicker';

/* Las reglas por destino de Tarifas y de Tiempos: cada una con su destino
   arriba y sus valores debajo. La prioridad no depende del orden de la
   lista —municipio, luego grupo, luego departamento—, asi que la lista no se
   reordena. */

interface RuleListProps<T extends { key: string; scope: Scope }> {
  idPrefix: string;
  rules: T[];
  groups: DestinationGroup[];
  errors: Record<string, string>;
  addLabel: string;
  emptyText: string;
  onChange: (rules: T[]) => void;
  onAdd: () => void;
  renderFields: (rule: T, update: (patch: Partial<T>) => void) => ReactNode;
}

export const RuleList = <T extends { key: string; scope: Scope }>({
  idPrefix,
  rules,
  groups,
  errors,
  addLabel,
  emptyText,
  onChange,
  onAdd,
  renderFields,
}: RuleListProps<T>) => {
  const update = (key: string, patch: Partial<T>) =>
    onChange(rules.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className='form-grid'>
      {rules.length === 0 && <p className='font-light form-grid-full mb-0'>{emptyText}</p>}

      {rules.map((rule, indice) => {
        const nombre = rule.scope.department || rule.scope.groupId
          ? scopeLabel(rule.scope, groups)
          : `Regla ${indice + 1}`;
        return (
          <fieldset key={rule.key} className='form-grid-full contact-area'>
            <div className='contact-area-head'>
              <span className='form-group-title'>{nombre}</span>
              <button
                type='button'
                className='btn btn-outline-secondary btn-sm'
                aria-label={`Quitar la regla de ${nombre}`}
                title='Quitar regla'
                onClick={() => onChange(rules.filter((r) => r.key !== rule.key))}
              >
                <X size={15} />
              </button>
            </div>
            <div className='form-grid'>
              <div className='form-grid-full'>
                <label className='form-label' htmlFor={`${idPrefix}-${rule.key}-destino`}>
                  Destino
                </label>
                <ScopePicker
                  id={`${idPrefix}-${rule.key}-destino`}
                  value={rule.scope}
                  groups={groups}
                  onChange={(scope) => update(rule.key, { scope } as Partial<T>)}
                />
              </div>
              {renderFields(rule, (patch) => update(rule.key, patch))}
            </div>
            {errors[rule.key] && (
              <small className='text-danger d-block'>{errors[rule.key]}</small>
            )}
          </fieldset>
        );
      })}

      <div className='form-grid-full logistics-group-actions'>
        <button type='button' className='btn btn-outline-secondary btn-sm btn-with-icon' onClick={onAdd}>
          <Plus size={15} /> {addLabel}
        </button>
        <small className='font-light'>
          Prioridad: municipio, grupo, departamento y, por último, la regla general.{' '}
          {groups.length === 0 && (
            <>
              Para agrupar destinos, crea un grupo en{' '}
              <Link href={blockPath('coverage')}>Cobertura de distribución</Link>.
            </>
          )}
        </small>
      </div>
    </div>
  );
};

export default RuleList;
