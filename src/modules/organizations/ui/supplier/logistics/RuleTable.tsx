'use client';

import type { ReactNode } from 'react';
import { Edit2, Trash2 } from 'react-feather';

import { citiesOf } from '@/shared/lib/colombia';

import { groupSize, scopeLabel } from '../../../lib/logistics';
import type { DestinationGroup, Scope } from '../../../model/logistics.types';

/* Las reglas por destino de Tarifas y de Tiempos, como tabla compacta: una
   fila por regla con sus valores y las acciones de editarla o eliminarla. El
   formulario completo va en un modal (RuleModal). Con quince departamentos
   la pantalla sigue cabiendo, y la tabla ya resume lo configurado.

   La prioridad no depende del orden —el municipio gana; grupos y
   departamentos empatan y, si se contradicen, se pide resolverlo al
   guardar—, asi que la lista no se reordena. */

export interface RuleColumn<T> {
  header: string;
  className?: string;
  render: (rule: T) => ReactNode;
}

/* "5 destinos", "Municipio" o "Departamento", debajo del nombre. */
const detalleAmbito = (scope: Scope, groups: DestinationGroup[]) => {
  if (scope.groupId) {
    const grupo = groups.find((g) => g.id === scope.groupId);
    if (!grupo) return null;
    const total = groupSize(grupo, citiesOf);
    return `${total} ${total === 1 ? 'destino' : 'destinos'}`;
  }
  return scope.city ? 'Municipio' : 'Departamento';
};

export const RuleTable = <T extends { key: string; scope: Scope }>({
  rules,
  groups,
  columns,
  errors,
  editLabel,
  removeLabel,
  emptyText,
  footer,
  onEdit,
  onRemove,
}: {
  rules: T[];
  groups: DestinationGroup[];
  columns: RuleColumn<T>[];
  errors: Record<string, string>;
  editLabel: string;
  removeLabel: string;
  emptyText: string;
  footer: string;
  onEdit: (rule: T) => void;
  onRemove: (key: string) => void;
}) => {
  if (rules.length === 0) return <p className='font-light mb-0'>{emptyText}</p>;

  return (
    <div className='catalog-panel rule-table'>
      <div className='catalog-table-scroll'>
        <table className='catalog-table'>
          <thead>
            <tr>
              <th>Destino</th>
              {columns.map((c) => (
                <th key={c.header} className={c.className}>
                  {c.header}
                </th>
              ))}
              <th className='actions'></th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => {
              const detalle = detalleAmbito(rule.scope, groups);
              return (
                <tr key={rule.key}>
                  <td>
                    <span className='catalog-product-text'>
                      <strong>{scopeLabel(rule.scope, groups)}</strong>
                      {detalle && <small className='font-light'>{detalle}</small>}
                      {errors[rule.key] && (
                        <small className='text-danger'>{errors[rule.key]}</small>
                      )}
                    </span>
                  </td>
                  {columns.map((c) => (
                    <td key={c.header} className={c.className}>
                      {c.render(rule)}
                    </td>
                  ))}
                  <td className='actions'>
                    <div className='row-actions'>
                      <button
                        type='button'
                        title={editLabel}
                        aria-label={editLabel}
                        onClick={() => onEdit(rule)}
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type='button'
                        className='is-danger'
                        title={removeLabel}
                        aria-label={removeLabel}
                        onClick={() => onRemove(rule.key)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className='catalog-panel-foot font-light'>{footer}</p>
    </div>
  );
};

export default RuleTable;
