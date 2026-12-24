'use client';

import { Plus } from 'react-feather';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import type { DestinationGroup } from '../../../model/logistics.types';
import DestinationGroupsEditor from './DestinationGroupsEditor';

/* Los grupos de destinos, fuera de la pantalla de Cobertura para que esta
   tenga un solo proposito: decidir a donde se entrega. Los cambios quedan en
   el formulario de la pantalla y se guardan con "Guardar cobertura". */
export const DestinationGroupsModal = ({
  isOpen,
  groups,
  errors,
  onChange,
  onCreateGroup,
  onClose,
}: {
  isOpen: boolean;
  groups: DestinationGroup[];
  errors: Record<string, string>;
  onChange: (groups: DestinationGroup[]) => void;
  onCreateGroup: () => void;
  onClose: () => void;
}) => (
  <Modal
    className='add-address-modal presentations-modal modal-sticky-footer'
    centered
    scrollable
    isOpen={isOpen}
    toggle={onClose}
  >
    <ModalHeader toggle={onClose}></ModalHeader>
    <ModalBody>
      <div className='coverage-groups-head'>
        <div>
          <h3>Grupos de destinos</h3>
          <p className='font-light'>
            Grupos reutilizables para configurar tarifas y tiempos sin repetir ciudades.
          </p>
        </div>
        <button
          type='button'
          className='btn btn-outline-secondary btn-sm btn-with-icon'
          onClick={onCreateGroup}
        >
          <Plus size={15} /> Crear grupo
        </button>
      </div>
      <DestinationGroupsEditor groups={groups} errors={errors} onChange={onChange} />
      <div className='alert alert-info mt-3 mb-0'>
        Los grupos son configuraciones logísticas de tu empresa, no una clasificación oficial.
      </div>
    </ModalBody>
    <ModalFooter className='text-end d-block'>
      <button type='button' className='btn btn-primary' onClick={onClose}>
        Aceptar
      </button>
    </ModalFooter>
  </Modal>
);

export default DestinationGroupsModal;
