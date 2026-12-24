'use client';

import type { ReactNode } from 'react';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import type { DestinationGroup, Scope } from '../../../model/logistics.types';
import ScopePicker from './ScopePicker';

/* El formulario de una regla por destino —su destino y sus valores—, para
   agregarla o editarla desde la tabla. Lo aceptado vuelve al formulario de
   la pantalla y se guarda con su boton, como el resto de cambios. */
export const RuleModal = <T extends { key: string; scope: Scope }>({
  idPrefix,
  title,
  rule,
  groups,
  error,
  renderFields,
  onChange,
  onAccept,
  onClose,
}: {
  idPrefix: string;
  title: string;
  rule: T | null;
  groups: DestinationGroup[];
  error: string | null;
  renderFields: (rule: T, update: (patch: Partial<T>) => void) => ReactNode;
  onChange: (rule: T) => void;
  onAccept: () => void;
  onClose: () => void;
}) => (
  <Modal
    className='add-address-modal rule-modal modal-sticky-footer'
    centered
    scrollable
    isOpen={rule !== null}
    toggle={onClose}
  >
    <ModalHeader toggle={onClose}></ModalHeader>
    {rule && (
      <>
        <ModalBody>
          <div className='box-head'>
            <h3>{title}</h3>
          </div>
          <div className='form-grid'>
            <div className='form-grid-full'>
              <label className='form-label' htmlFor={`${idPrefix}-destino`}>
                Destino o grupo
              </label>
              <ScopePicker
                id={`${idPrefix}-destino`}
                value={rule.scope}
                groups={groups}
                onChange={(scope) => onChange({ ...rule, scope })}
              />
            </div>
            {renderFields(rule, (patch) => onChange({ ...rule, ...patch }))}
          </div>
          {error && <div className='alert alert-danger mt-3 mb-0'>{error}</div>}
        </ModalBody>
        <ModalFooter className='text-end d-block'>
          <button type='button' className='btn btn-outline-secondary me-2' onClick={onClose}>
            Cancelar
          </button>
          <button type='button' className='btn btn-primary' onClick={onAccept}>
            Aceptar
          </button>
        </ModalFooter>
      </>
    )}
  </Modal>
);

export default RuleModal;
