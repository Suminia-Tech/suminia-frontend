'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown } from 'react-feather';

import { ManagementCenter } from '@/modules/insights';
import { useGetBillingQuery } from '@/modules/orders';
import { PageHeader, PageSkeleton, Panel } from '@/shared/ui';


/* El resumen del personal de Suminia: que hay que hacer hoy y cuanto se movio.

   Vive aqui y no en un modulo porque cruza dos —insights para el centro de
   gestion, orders para lo que se facturo— y un modulo nunca importa otro.

   Dice dos cosas, en este orden. Primero lo que espera una accion del
   equipo, con el centro de gestion. Despues el dinero, que es lo que se
   consulta cuando no hay nada pendiente. La facturacion sale de
   /orders/billing, que la agrupa por mes en el backend. */

const pesos = (valor: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);

/* "Octubre de 2026". El mes llega como "2026-10" y se lee en UTC para que no
   retroceda un dia —y con el, un mes— por la zona horaria. */
const FORMATO_MES = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const nombreDelMes = (month: string) => {
  const texto = FORMATO_MES.format(new Date(`${month}-01T00:00:00Z`));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/* El mes en curso en Colombia, como lo agrupa el backend: "2026-10". */
const mesActual = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());

export const AdminSummary = () => {
  const { data: facturacion, isLoading: cargandoFacturacion } = useGetBillingQuery();
  const [verAnteriores, setVerAnteriores] = useState(false);
  /* Mientras llegan las cuentas, el esqueleto del resumen: antes se pintaba
     con todo en cero —"no hay pendientes", facturado $0— y despues cambiaba,
     que se leia como un dato falso. */
  const cargando = cargandoFacturacion;

  /* Se ve el mes en curso; los anteriores quedan plegados debajo. Un mes sin
     pedidos no llega del backend, de modo que el actual se completa en cero
     en vez de desaparecer. */
  const mes = mesActual();
  const meses = facturacion?.data ?? [];
  const actual = meses.find((item) => item.month === mes) ?? {
    month: mes,
    orders: 0,
    billed: 0,
    commission: 0,
  };
  const anteriores = meses.filter((item) => item.month < mes);

  if (cargando) return <PageSkeleton variant='summary' />;

  return (
    <>
      <PageHeader
        title='Resumen'
        description='Lo que requiere una acción del equipo y lo que se ha facturado en la plataforma.'
      />

      <ManagementCenter />

      <Panel
        title='Facturación'
        description={`${nombreDelMes(mes)}. Sobre los pedidos que no se anularon ni se rechazaron: esos no se cobran.`}
        aside={
          <Link href='/admin/orders' className='btn btn-outline-secondary btn-sm'>
            Ver los pedidos
          </Link>
        }
      >
        <ul className='data-list'>
          <li>
            <span className='font-light'>Pedidos</span>
            <span>{actual.orders}</span>
          </li>
          <li>
            <span className='font-light'>Facturado</span>
            <span>{pesos(actual.billed)}</span>
          </li>
          <li>
            <span className='font-light'>Margen de Suminia</span>
            <span>{pesos(actual.commission)}</span>
          </li>
        </ul>

        {/* Los meses anteriores, plegados: se consultan, no se miran cada
            dia. El mismo control que el historial de versiones de los
            documentos. */}
        {anteriores.length > 0 && (
          <>
            <button
              type='button'
              className='document-history-toggle'
              aria-expanded={verAnteriores}
              onClick={() => setVerAnteriores((current) => !current)}
            >
              <ChevronDown size={14} />
              {verAnteriores ? 'Ocultar' : 'Ver'} meses anteriores ({anteriores.length})
            </button>
            {verAnteriores && (
              <div className='catalog-table-scroll billing-history'>
                <table className='catalog-table'>
                  <thead>
                    <tr>
                      <th>Mes</th>
                      <th className='num'>Pedidos</th>
                      <th className='num'>Facturado</th>
                      <th className='num'>Margen de Suminia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anteriores.map((item) => (
                      <tr key={item.month}>
                        <td>{nombreDelMes(item.month)}</td>
                        <td className='num'>{item.orders}</td>
                        <td className='num'>{pesos(item.billed)}</td>
                        <td className='num'>{pesos(item.commission)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Panel>
    </>
  );
};

export default AdminSummary;
