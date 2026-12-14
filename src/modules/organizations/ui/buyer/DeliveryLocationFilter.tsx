'use client';

import { useGetDeliveryLocationsQuery } from '../../api/deliveryLocationsApi';

/* Las sedes de la empresa como filtro: "Todas las sedes" y cada una. Lo usa
   "Mis pedidos", que vive en otro modulo y la recibe de la pagina. Sin sedes
   —o sin permiso para verlas— no se pinta. */
export const DeliveryLocationFilter = ({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: string;
  onChange: (locationId: string) => void;
}) => {
  const { data, isError } = useGetDeliveryLocationsQuery();
  const locations = data?.data ?? [];

  if (isError || locations.length === 0) return null;

  return (
    <select
      id={id}
      className='form-control'
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value=''>Todas las sedes</option>
      {locations.map((location) => (
        <option key={location.id} value={location.id}>
          {location.name} · {location.city}
        </option>
      ))}
    </select>
  );
};

export default DeliveryLocationFilter;
