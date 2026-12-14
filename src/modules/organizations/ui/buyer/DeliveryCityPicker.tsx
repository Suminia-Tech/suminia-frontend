'use client';

import { useEffect, useState } from 'react';

import Link from 'next/link';
import { Check, ChevronDown, MapPin } from 'react-feather';
import { Dropdown, DropdownMenu, DropdownToggle } from 'reactstrap';

import { useDeliveryLocationId } from '@/shared/hooks/useStorePreferences';
import { deliveryPicker } from '@/shared/lib/deliveryPicker';
import { uiPreferences } from '@/shared/lib/uiPreferences';

import { useGetDeliveryLocationsQuery } from '../../api/deliveryLocationsApi';

/* "Entregar en Medellín, Antioquia", en la cabecera de la tienda.

   Es a donde se compra, no un filtro: por eso vive arriba, a la vista en todas
   las paginas, y no en el panel del catalogo. La sede elegida se guarda como
   preferencia y el catalogo la lee para calcular envio y entrega.

   Arranca en la predeterminada, como al confirmar un pedido, y vuelve a ella si
   la guardada no es de esta empresa. Sin sedes —o sin permiso para verlas— no
   se pinta. */
export const DeliveryCityPicker = () => {
  const { data, isError } = useGetDeliveryLocationsQuery();
  const locations = data?.data ?? [];
  const elegida = useDeliveryLocationId();
  const [abierto, setAbierto] = useState(false);

  const actual = locations.find((location) => location.id === elegida);
  const predeterminada =
    locations.find((location) => location.isDefault) ?? locations[0];

  useEffect(() => {
    if (!actual && predeterminada) uiPreferences.setDeliveryLocationId(predeterminada.id);
  }, [actual, predeterminada]);

  /* "Cambiar destino" desde la ficha del producto abre este mismo menu. */
  useEffect(() => deliveryPicker.onOpen(() => setAbierto(true)), []);

  if (isError || !actual) return null;

  /* "Medellín, Antioquia". Bogota es ciudad y distrito a la vez: el
     departamento repetiria la ciudad. */
  const ciudad = (location: (typeof locations)[number]) => {
    const igual = (a: string, b: string) =>
      a.replace(/\.$/, '').toLocaleLowerCase('es') === b.replace(/\.$/, '').toLocaleLowerCase('es');
    return location.department && !igual(location.city, location.department)
      ? `${location.city}, ${location.department}`
      : location.city;
  };

  return (
    <Dropdown
      className='delivery-city'
      isOpen={abierto}
      toggle={() => setAbierto(!abierto)}
    >
      <DropdownToggle tag='button' type='button' className='delivery-city-toggle'>
        <MapPin size={18} />
        <span className='delivery-city-text'>
          <small className='font-light'>Entregar en</small>
          <strong>{ciudad(actual)}</strong>
        </span>
        <ChevronDown size={16} />
      </DropdownToggle>
      <DropdownMenu className='delivery-city-menu'>
        <p className='delivery-city-title'>Sede de entrega</p>
        <ul className='delivery-city-list'>
          {locations.map((location) => (
            <li key={location.id}>
              <button
                type='button'
                className={`delivery-city-option${location.id === actual.id ? ' is-active' : ''}`}
                onClick={() => {
                  uiPreferences.setDeliveryLocationId(location.id);
                  setAbierto(false);
                }}
              >
                <span>
                  <strong>{location.name}</strong>
                  <small className='font-light'>
                    {location.address} · {ciudad(location)}
                  </small>
                </span>
                {location.id === actual.id && <Check size={16} />}
              </button>
            </li>
          ))}
        </ul>
        <Link
          href='/buyer/account/locations'
          className='delivery-city-manage'
          onClick={() => setAbierto(false)}
        >
          Administrar sedes
        </Link>
      </DropdownMenu>
    </Dropdown>
  );
};

export default DeliveryCityPicker;
