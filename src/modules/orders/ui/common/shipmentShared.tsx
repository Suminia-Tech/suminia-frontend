'use client';

import { createContext, type ComponentType, type ReactNode } from 'react';

/* Lo que comparten el resumen del pedido, el panel para completar un envio y
   el aviso del catalogo. */

export const pesos = (valor: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);

/* La barra hacia el envio gratuito, con lo acumulado y la meta debajo. */
export const ShipmentProgressBar = ({
  label,
  reached,
  goal,
}: {
  label: string;
  reached: number;
  goal: number;
}) => {
  const porcentaje = goal > 0 ? Math.min(100, Math.round((reached / goal) * 100)) : 0;
  return (
    <>
      <div
        className='shipment-progress-bar'
        role='progressbar'
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Avance hacia el envío gratuito del ${label}`}
      >
        <span style={{ width: `${porcentaje}%` }} />
      </div>
      <div className='shipment-progress-scale font-light'>
        <span>{pesos(reached)}</span>
        <span>Meta: {pesos(goal)}</span>
      </div>
    </>
  );
};

/* Los productos que completan un envio y el boton para agregarlos son de
   otros modulos —products y cart—. La pagina los entrega aqui por contexto, y
   no por props, porque los usa una pieza que va varios niveles por debajo,
   dentro de la pantalla del carrito. Sin ellos, "Ver productos elegibles" lleva
   al catalogo filtrado. */
export interface EligibleSlots {
  /* El boton lo define el carrito y aqui solo se pasa de largo a la lista:
     orders no conoce sus props. */
  List: ComponentType<{ anchorProductId: string; Action?: ComponentType<any> }>;
  Action?: ComponentType<any>;
}

export const EligibleContext = createContext<EligibleSlots | null>(null);

export const EligibleProductsProvider = ({
  children,
  ...slots
}: EligibleSlots & { children: ReactNode }) => (
  <EligibleContext.Provider value={slots}>{children}</EligibleContext.Provider>
);
