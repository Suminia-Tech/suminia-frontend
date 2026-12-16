'use client';

import type { ReactNode } from 'react';

import type { DestinationGroup, Scope } from '../../../model/logistics.types';
import ScopePicker from './ScopePicker';

/* Las reglas por destino de Tarifas y de Tiempos: una tarjeta por regla con
   su destino, sus valores y el boton de eliminarla. La prioridad no depende
   del orden —municipio, grupo, departamento, general—, asi que la lista no
   se reordena. */

interface RuleListProps<T extends { key: string; scope: Scope }> {
  idPrefix: string;
  rules: T[];
  groups: DestinationGroup[];
  errors: Record<string, string>;
  removeLabel: string;
  emptyText: string;
  onChange: (rules: T[]) => void;
  renderFields: (rule: T, update: (patch: Partial<T>) => void) => ReactNode;
}

export const RuleList = <T extends { key: string; scope: Scope }>({
  idPrefix,
  rules,
  groups,
  errors,
  removeLabel,
  emptyText,
  onChange,
  renderFields,
}: RuleListProps<T>) => {
  const update = (key: string, patch: Partial<T>) =>
    onChange(rules.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  if (rules.length === 0) return <p className='font-light mb-0'>{emptyText}</p>;

  return (
    <>
      {rules.map((rule) => (
        <div key={rule.key} className='logistics-rule'>
          <div className='form-grid'>
            <div className='form-grid-full'>
              <label className='form-label' htmlFor={`${idPrefix}-${rule.key}-destino`}>
                Destino o grupo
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
          {errors[rule.key] && <small className='text-danger d-block mt-2'>{errors[rule.key]}</small>}
          <button
            type='button'
            className='btn btn-sm btn-outline-danger mt-3'
            onClick={() => onChange(rules.filter((r) => r.key !== rule.key))}
          >
            {removeLabel}
          </button>
        </div>
      ))}
    </>
  );
};

export default RuleList;
