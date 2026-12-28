'use client';

import { useState, type FormEvent } from 'react';
import { Modal } from 'reactstrap';

import { useVisitorCity } from '@/shared/hooks/useStorePreferences';
import { uiPreferences } from '@/shared/lib/uiPreferences';
import { CitySelect, DepartmentSelect, SiteIcon } from '@/shared/ui';

/* "Ingresa tu ubicación", bajo el logotipo, para quien no ha iniciado sesion.
   Es la ciudad donde recibiria sus pedidos y se recuerda en el navegador. Al
   entrar como comprador la sustituye el selector de sedes de su empresa, que es
   el que calcula envio y entrega.

   Se guarda "Ciudad|Departamento": hay ciudades con el mismo nombre. */
export const VisitorCityPicker = () => {
  const saved = useVisitorCity();
  const [savedCity = '', savedDepartment = ''] = saved.split('|');
  const [open, setOpen] = useState(false);
  const [department, setDepartment] = useState('');
  const [city, setCity] = useState('');
  const close = () => setOpen(false);

  const start = () => {
    setDepartment(savedDepartment);
    setCity(savedCity);
    setOpen(true);
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    uiPreferences.setVisitorCity(`${city}|${department}`);
    close();
  };

  return (
    <>
      <button type='button' className='site-location' aria-haspopup='dialog' onClick={start}>
        <SiteIcon name='pin' />
        <span>
          <small>{savedCity ? 'Entregar en ' : 'Ingresa tu '}</small>
          <b>{savedCity || 'ubicación'}</b>
        </span>
      </button>
      <Modal isOpen={open} toggle={close} centered className='site-ui site-dialog' labelledBy='location-title'>
        <button type='button' className='site-dialog-close' aria-label='Cerrar' onClick={close}>
          <SiteIcon name='close' />
        </button>
        <h2 id='location-title'>Ubicación de entrega</h2>
        <p>Selecciona la ciudad donde recibirás tus pedidos.</p>
        <form onSubmit={save}>
          <div className='site-field'>
            <label htmlFor='location-department'>Departamento</label>
            <DepartmentSelect
              id='location-department'
              className='site-select'
              placeholder='Selecciona un departamento'
              value={department}
              required
              onChange={(value) => {
                setDepartment(value);
                setCity('');
              }}
            />
          </div>
          <div className='site-field'>
            <label htmlFor='location-city'>Ciudad</label>
            <CitySelect
              id='location-city'
              className='site-select'
              placeholder='Selecciona una ciudad'
              department={department}
              value={city}
              required
              onChange={setCity}
            />
          </div>
          <div className='site-actions'>
            <button type='submit' className='site-btn'>
              Guardar ubicación
            </button>
            <button type='button' className='site-btn is-secondary' onClick={close}>
              Cancelar
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default VisitorCityPicker;
