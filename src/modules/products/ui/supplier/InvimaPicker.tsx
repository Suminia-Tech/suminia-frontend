'use client';

import { useRef, useState } from 'react';
import { Check, Search, X } from 'react-feather';

import { formatDay } from '@/shared/lib/dates';

import {
  useSearchCatalogMedicinesQuery,
  useSearchCatalogRegistrationsQuery,
} from '../../api/productsApi';
import { riskClass } from '../../lib/invimaRegistration';
import { PRODUCT_TYPE_LABEL } from '../../lib/productTypes';
import type {
  CatalogMedicine,
  CatalogMedicineSearchResult,
  CatalogRegistration,
} from '../../model/product.types';

/* El buscador del INVIMA: lo primero que diligencia el proveedor.

   Busca a la vez en el maestro de medicamentos y en los registros sanitarios
   de dispositivos medicos, reactivos y productos de higiene. Elegir un
   resultado le diligencia la clasificacion sanitaria y los datos del registro;
   si no lo encuentra, sigue y los escribe a mano.

   Elegir el medicamento del maestro del INVIMA en vez de describirlo.

   Antes esto eran cinco campos de texto —principio activo, concentracion, forma
   farmaceutica, via, registro— que el proveedor rellenaba a mano. Se equivocaba,
   y sobre todo: dos proveedores del mismo medicamento escribian dos fichas
   distintas que nada relacionaba, de modo que el comprador no podia compararlas.

   Ahora escribe lo que sabe —la marca, el principio activo, el registro, el
   CUM— y elige una fila que ya existe. Es menos trabajo para el y es lo que
   pone su oferta al lado de las demas. */

/* Menos de tres letras devuelve vacio en el backend: con una o dos, cualquier
   termino saca miles de resultados y ninguno sirve. */
const MIN_TERM = 3;

/* Lo justo para que no se dispare una consulta por tecla sin que se note
   lentitud al escribir. */
const DEBOUNCE_MS = 300;

const principiosText = (medicine: {
  principiosActivos: { nombre: string; cantidad: string | null; unidad: string | null }[];
}): string =>
  medicine.principiosActivos
    .map((principio) =>
      [principio.nombre, principio.cantidad, principio.unidad].filter(Boolean).join(' '),
    )
    .join(' + ');

/* Solo la concentracion: "500 mg", o "10 mg + 40 mg" si combina principios,
   en el mismo orden que sus nombres. Vacio si el INVIMA no la declara. */
const concentracionText = (medicine: {
  principiosActivos: { cantidad: string | null; unidad: string | null }[];
}): string =>
  medicine.principiosActivos.some((principio) => principio.cantidad)
    ? medicine.principiosActivos
        .map((principio) =>
          [principio.cantidad, principio.unidad].filter(Boolean).join(' ') || '—',
        )
        .join(' + ')
    : '';

interface InvimaPickerProps {
  /** El medicamento elegido, si ya lo hay. Al editar viene del producto. */
  selected: CatalogMedicine | null;
  onSelect: (medicine: CatalogMedicineSearchResult | null) => void;
  /** El registro de dispositivo, reactivo o producto de higiene elegido. */
  selectedRegistration: CatalogRegistration | null;
  onSelectRegistration: (registration: CatalogRegistration | null) => void;
  error?: string;
}

const InvimaPicker = ({
  selected,
  onSelect,
  selectedRegistration,
  onSelectRegistration,
  error,
}: InvimaPickerProps) => {
  const [term, setTerm] = useState('');
  /* El termino que de verdad consulta, retrasado. Se lleva en su propio estado
     y no en un efecto sobre `term`: un efecto que llama a setState vuelve a
     renderizar por nada y el lint del proyecto lo prohibe. */
  const [debounced, setDebounced] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const skip = debounced.trim().length < MIN_TERM;
  const { data, isFetching: fetchingMedicines } = useSearchCatalogMedicinesQuery(debounced, {
    skip,
  });
  const { data: registrationsData, isFetching: fetchingRegistrations } =
    useSearchCatalogRegistrationsQuery(debounced, { skip });

  const results = data?.data ?? [];
  const registrations = registrationsData?.data ?? [];
  const isFetching = fetchingMedicines || fetchingRegistrations;

  const clear = () => {
    setTerm('');
    setDebounced('');
  };

  const handleTerm = (value: string) => {
    setTerm(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
  };

  /* Ya elegido: se enseña la ficha en vez del buscador. Lo que importa aqui no
     es seguir buscando, es poder comprobar de un vistazo que es el correcto —el
     registro sanitario y la concentracion distinguen dos presentaciones que se
     llaman igual. */
  if (selected) {
    return (
      <div className='catalog-picked'>
        <div className='catalog-picked-body'>
          <span className='catalog-picked-badge'>
            <Check size={13} />
            Información obtenida del INVIMA
          </span>
          <h6>{selected.producto}</h6>
          {/* La concentracion con su nombre: es lo primero que se pregunta de un
              medicamento, y en una sola linea con el principio activo no se
              leia como dato propio. Viene del INVIMA, no se escribe. */}
          <dl className='catalog-picked-meta'>
            {selected.principiosActivos.length > 0 && (
              <div>
                <dt>
                  {selected.principiosActivos.length === 1
                    ? 'Principio activo'
                    : 'Principios activos'}
                </dt>
                <dd>{selected.principiosActivos.map((p) => p.nombre).join(' + ')}</dd>
              </div>
            )}
            {concentracionText(selected) && (
              <div>
                <dt>Concentración</dt>
                <dd>{concentracionText(selected)}</dd>
              </div>
            )}
            <div>
              <dt>Registro sanitario</dt>
              <dd>{selected.registroSanitario}</dd>
            </div>
            {selected.formaFarmaceutica && (
              <div>
                <dt>Forma farmacéutica</dt>
                <dd>{selected.formaFarmaceutica}</dd>
              </div>
            )}
            {selected.viasAdministracion.length > 0 && (
              <div>
                <dt>Vía de administración</dt>
                <dd>{selected.viasAdministracion.join(', ')}</dd>
              </div>
            )}
            {selected.titular && (
              <div>
                <dt>Titular</dt>
                <dd>{selected.titular}</dd>
              </div>
            )}
            {selected.atc && (
              <div>
                <dt>ATC</dt>
                <dd>
                  {selected.atc}
                  {selected.descripcionAtc ? ` · ${selected.descripcionAtc}` : ''}
                </dd>
              </div>
            )}
          </dl>
        </div>
        <button
          type='button'
          className='catalog-picked-clear'
          onClick={() => {
            onSelect(null);
            clear();
          }}
          aria-label='Elegir otro medicamento'
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  /* Un registro de dispositivo, reactivo o producto de higiene ampara muchas
     referencias: se muestra lo que se tomo de el, y el nombre de la referencia
     lo escribe el proveedor. */
  if (selectedRegistration) {
    const vence = formatDay(selectedRegistration.fechaVencimiento);
    return (
      <div className='catalog-picked'>
        <div className='catalog-picked-body'>
          <span className='catalog-picked-badge'>
            <Check size={13} />
            Información obtenida del INVIMA
          </span>
          <h6>{selectedRegistration.producto}</h6>
          <dl className='catalog-picked-meta'>
            <div>
              <dt>Clasificación sanitaria</dt>
              <dd>{PRODUCT_TYPE_LABEL[selectedRegistration.productType]}</dd>
            </div>
            <div>
              <dt>Registro sanitario</dt>
              <dd>{selectedRegistration.registroSanitario}</dd>
            </div>
            {selectedRegistration.marca && (
              <div>
                <dt>Marca</dt>
                <dd>{selectedRegistration.marca}</dd>
              </div>
            )}
            {selectedRegistration.fabricante && (
              <div>
                <dt>Fabricante</dt>
                <dd>{selectedRegistration.fabricante}</dd>
              </div>
            )}
            {selectedRegistration.titular && (
              <div>
                <dt>Titular</dt>
                <dd>{selectedRegistration.titular}</dd>
              </div>
            )}
            {selectedRegistration.nivelRiesgo && (
              <div>
                <dt>Nivel de riesgo</dt>
                <dd>{riskClass(selectedRegistration.nivelRiesgo)}</dd>
              </div>
            )}
            {vence && (
              <div>
                <dt>Vencimiento del registro</dt>
                <dd>{vence}</dd>
              </div>
            )}
          </dl>
        </div>
        <button
          type='button'
          className='catalog-picked-clear'
          onClick={() => {
            onSelectRegistration(null);
            clear();
          }}
          aria-label='Elegir otro registro'
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  const tooShort = term.trim().length > 0 && term.trim().length < MIN_TERM;
  const searched = debounced.trim().length >= MIN_TERM && !isFetching;

  return (
    /* `medicine-search` y no `catalog-search`: esa es la barra de busqueda de
       las listas, que pone todo en fila, y aqui el campo quedaba aplastado con
       el error y el aviso al lado como columnas. */
    <div className='medicine-search'>
      <div className='catalog-search-field'>
        <Search size={15} />
        <input
          type='text'
          className='form-control'
          placeholder='Nombre del producto, marca, registro sanitario, principio activo o CUM'
          value={term}
          onChange={(event) => handleTerm(event.target.value)}
        />
      </div>

      {error && <span className='field-error'>{error}</span>}

      {tooShort && (
        <p className='catalog-search-hint'>Escribe al menos {MIN_TERM} letras</p>
      )}

      {isFetching && <p className='catalog-search-hint'>Buscando…</p>}

      {/* Que pasa si no esta: el listado es el oficial del INVIMA con los
          registros vigentes, de modo que no estar suele ser registro vencido o
          un nombre escrito distinto. Se le dice que probar y a quien acudir,
          en vez de dejarlo frente a un "no hay" sin salida. */}
      {searched && results.length === 0 && registrations.length === 0 && (
        <div className='catalog-search-hint'>
          <p className='mb-1'>
            No encontramos ningún producto con registro sanitario vigente que coincida.
          </p>
          <p className='mb-0'>
            Prueba con el número de registro sanitario, la marca o el principio activo.
            Si tu producto no requiere registro sanitario o es un medicamento vital no
            disponible, continúa y diligencia sus datos a mano.
          </p>
        </div>
      )}

      {(results.length > 0 || registrations.length > 0) && (
        <ul className='catalog-results'>
          {results.map((medicine) => (
            <li key={medicine.id}>
              <button type='button' onClick={() => onSelect(medicine)}>
                <span className='catalog-result-name'>{medicine.producto}</span>
                <span className='catalog-result-principios'>
                  {principiosText(medicine)}
                </span>
                <span className='catalog-result-meta'>
                  Medicamento · {medicine.registroSanitario}
                  {medicine.formaFarmaceutica ? ` · ${medicine.formaFarmaceutica}` : ''}
                  {` · ${medicine.presentationCount} ${medicine.presentationCount === 1 ? 'presentación' : 'presentaciones'}`}
                </span>
              </button>
            </li>
          ))}
          {registrations.map((registration) => (
            <li key={registration.id}>
              <button type='button' onClick={() => onSelectRegistration(registration)}>
                <span className='catalog-result-name'>{registration.producto}</span>
                {(registration.marca || registration.titular) && (
                  <span className='catalog-result-principios'>
                    {[registration.marca && `Marca ${registration.marca}`, registration.titular]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
                <span className='catalog-result-meta'>
                  {PRODUCT_TYPE_LABEL[registration.productType]} ·{' '}
                  {registration.registroSanitario}
                  {registration.nivelRiesgo ? ` · Riesgo ${riskClass(registration.nivelRiesgo)}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default InvimaPicker;
