'use client';

import { Fragment } from 'react';
import { Plus, X } from 'react-feather';

import { CitySelect, DepartmentSelect, MoneyInput } from '@/shared/ui';

import { MAX_ZONES, ZONE_SHIPPING_OPTIONS, emptyZone, type ZoneValues } from '../../lib/zones';
import type { ZoneShipping } from '../../model/organization.types';
import { DeliveryTimeInput } from './DeliveryTimeFields';

/* Las zonas de la cobertura, cada una con su tiempo de entrega y su envio,
   con la misma estructura que las bodegas: un bloque por zona con su boton de
   quitar, y el de añadir debajo.

   Con `national`, la primera zona es la del pais: no se quita ni se elige su
   lugar, y sus condiciones son las generales. */

interface ZonesFieldsProps {
  zones: ZoneValues[];
  errors: Record<number, string>;
  national: boolean;
  onChange: (zones: ZoneValues[]) => void;
}

export const ZonesFields = ({ zones, errors, national, onChange }: ZonesFieldsProps) => {
  const setZone = (index: number, patch: Partial<ZoneValues>) =>
    onChange(zones.map((zone, i) => (i === index ? { ...zone, ...patch } : zone)));

  return (
    <>
      {zones.map((zone, index) => {
        const id = (field: string) => `zona-${index}-${field}`;
        const delPais = national && index === 0;
        const titulo = delPais
          ? 'Todo el país'
          : zone.city || zone.department || `Zona ${national ? index : index + 1}`;
        return (
          <Fragment key={index}>
          <fieldset className='form-grid-full contact-area zone-area'>
            <div className='contact-area-head'>
              <span className='form-group-title'>{titulo}</span>
              {!delPais && (
                <button
                  type='button'
                  className='btn btn-outline-secondary btn-sm'
                  aria-label='Quitar zona'
                  title='Quitar zona'
                  onClick={() => onChange(zones.filter((_, i) => i !== index))}
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className='form-grid'>
              {!delPais && (
                <>
                  <div>
                    <label className='form-label' htmlFor={id('departamento')}>
                      Departamento
                    </label>
                    <DepartmentSelect
                      id={id('departamento')}
                      placeholder='Selecciona un departamento'
                      value={zone.department}
                      onChange={(department) => setZone(index, { department, city: '' })}
                    />
                  </div>
                  <div>
                    <label className='form-label' htmlFor={id('municipio')}>
                      Municipio
                    </label>
                    {/* Vacio es todo el departamento: la opcion vacia lo dice. */}
                    <CitySelect
                      id={id('municipio')}
                      placeholder='Todo el departamento'
                      department={zone.department}
                      value={zone.city}
                      onChange={(city) => setZone(index, { city })}
                    />
                  </div>
                </>
              )}
              <div>
                <label className='form-label' htmlFor={id('entrega')}>
                  Tiempo de entrega
                </label>
                <DeliveryTimeInput
                  id={id('entrega')}
                  value={zone.delivery}
                  onChange={(delivery) => setZone(index, { delivery })}
                />
              </div>
              <div>
                <label className='form-label' htmlFor={id('envio')}>
                  Costo de envío
                </label>
                <select
                  id={id('envio')}
                  className='form-control'
                  value={zone.shipping}
                  onChange={(event) =>
                    setZone(index, { shipping: event.target.value as ZoneShipping | '' })
                  }
                >
                  {zone.shipping === '' && (
                    <option value='' disabled>
                      Elige una opción
                    </option>
                  )}
                  {ZONE_SHIPPING_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              {zone.shipping === 'FREE_FROM_AMOUNT' && (
                <div>
                  <label className='form-label' htmlFor={id('monto')}>
                    Envío gratuito desde (COP)
                  </label>
                  <MoneyInput
                    id={id('monto')}
                    placeholder='200000'
                    value={zone.freeShippingFrom}
                    onChange={(freeShippingFrom) => setZone(index, { freeShippingFrom })}
                  />
                  <small className='font-light'>Valor de la orden de compra, antes de IVA.</small>
                </div>
              )}
              {(zone.shipping === 'PAID' || zone.shipping === 'FREE_FROM_AMOUNT') && (
                <div>
                  <label className='form-label' htmlFor={id('tarifa')}>
                    {zone.shipping === 'FREE_FROM_AMOUNT'
                      ? 'Tarifa si no se alcanza el monto (COP)'
                      : 'Tarifa de envío (COP)'}
                  </label>
                  <MoneyInput
                    id={id('tarifa')}
                    placeholder='15000'
                    value={zone.shippingCost}
                    onChange={(shippingCost) => setZone(index, { shippingCost })}
                  />
                  <small className='font-light'>IVA incluido.</small>
                </div>
              )}
            </div>
            {errors[index] && <small className='text-danger'>{errors[index]}</small>}
          </fieldset>
          {/* Tras las condiciones generales, antes de las que cambian. */}
          {delPais && zones.length > 1 && (
            <p className='font-light form-grid-full mb-0'>
              En los siguientes departamentos o municipios aplican condiciones distintas de las de
              todo el país.
            </p>
          )}
          </Fragment>
        );
      })}

      {zones.length < MAX_ZONES && (
        <div className='form-grid-full'>
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => onChange([...zones, emptyZone()])}
          >
            <Plus size={15} /> {national ? 'Añadir condición por zona' : 'Añadir zona'}
          </button>
        </div>
      )}
    </>
  );
};

export default ZonesFields;
