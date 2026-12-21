'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Package,
  ShoppingCart,
  Truck,
  Users,
  type Icon,
} from 'react-feather';

import { Panel, SkeletonTasks } from '@/shared/ui';

import { useGetTasksQuery } from '../api/insightsApi';
import type { TaskItem, TaskKind } from '../model/insights.types';

/* El centro de gestion del personal: que hay que atender y por donde empezar.

   Arriba, un recuadro por tipo de pendiente con su total. Debajo, las acciones
   mas urgentes de todos los tipos; al elegir un recuadro, la lista muestra
   solo las de ese tipo y el enlace a su listado completo. Asi quien entra cada
   mañana no tiene que recorrer las notificaciones para saber que hacer. */

interface Tipo {
  label: string;
  icon: Icon;
  /* Lo que se cae o se le incumple a alguien si nadie lo atiende. */
  urgent: boolean;
  /* El listado donde estan todos, si lo hay. */
  href?: string;
  empty: string;
}

const TIPOS: Record<TaskKind, Tipo> = {
  claims: {
    label: 'Pedidos con novedades',
    icon: AlertTriangle,
    urgent: true,
    href: '/admin/finance/claims',
    empty: 'No hay novedades abiertas.',
  },
  toConfirm: {
    label: 'Pedidos por confirmar',
    icon: ShoppingCart,
    urgent: false,
    empty: 'No hay pedidos pendientes de confirmación del proveedor.',
  },
  lateDispatch: {
    label: 'Despachos retrasados',
    icon: Truck,
    urgent: true,
    empty: 'No hay despachos retrasados.',
  },
  payments: {
    label: 'Pagos por verificar',
    icon: CreditCard,
    urgent: true,
    href: '/admin/finance/payments',
    empty: 'No hay comprobantes de pago por verificar.',
  },
  suppliers: {
    label: 'Proveedores por validar',
    icon: Briefcase,
    urgent: false,
    href: '/admin/suppliers',
    empty: 'No hay proveedores con solicitud de validación.',
  },
  buyers: {
    label: 'Compradores por validar',
    icon: Users,
    urgent: false,
    href: '/admin/buyers',
    empty: 'No hay compradores con solicitud de validación.',
  },
  products: {
    label: 'Productos por revisar',
    icon: Package,
    urgent: false,
    href: '/admin/products',
    empty: 'No hay productos pendientes de revisión técnica.',
  },
  documents: {
    label: 'Documentos por vencer',
    icon: FileText,
    urgent: false,
    empty: 'No hay documentos vencidos ni próximos a vencer.',
  },
};

const Acciones = ({ items, empty }: { items: TaskItem[]; empty: string }) =>
  items.length === 0 ? (
    <p className='summary-ready'>
      <Check size={17} />
      {empty}
    </p>
  ) : (
    <ul className='task-list'>
      {items.map((item) => (
        <li key={`${item.kind}-${item.href}-${item.title}`}>
          <Link href={item.href}>
            <span
              className={`task-dot ${item.priority === 'HIGH' ? 'is-high' : 'is-medium'}`}
              aria-label={item.priority === 'HIGH' ? 'Prioridad alta' : 'Prioridad media'}
            />
            <span className='task-text'>
              <strong>{item.title}</strong>
              <span className='font-light'>{item.detail}</span>
            </span>
            <ChevronRight size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );

export const ManagementCenter = () => {
  const { data, isLoading, isError } = useGetTasksQuery();
  const [elegido, setElegido] = useState<TaskKind | null>(null);

  if (isLoading) {
    return (
      <Panel
        title='Centro de gestión'
        description='Lo que requiere una acción del equipo de Suminia. Selecciona un recuadro para ver sus pendientes.'
      >
        <span className='visually-hidden'>Cargando</span>
        <SkeletonTasks />
      </Panel>
    );
  }
  if (isError || !data) {
    return (
      <Panel title='Centro de gestión'>
        <div className='alert alert-danger'>No fue posible consultar los pendientes. Recarga la página.</div>
      </Panel>
    );
  }

  const { groups, priority } = data.data;
  const grupo = elegido ? groups.find((g) => g.kind === elegido) : undefined;
  const tipo = elegido ? TIPOS[elegido] : undefined;

  return (
    <Panel
      title='Centro de gestión'
      description='Lo que requiere una acción del equipo de Suminia. Selecciona un recuadro para ver sus pendientes.'
      aside={
        <Link href='/admin/activity' className='btn btn-outline-secondary btn-sm btn-with-icon'>
          <Clock size={14} />
          Historial de actividad
        </Link>
      }
    >
      <div className='kpi-grid task-grid'>
        {groups.map((g) => {
          const t = TIPOS[g.kind];
          const IconoTipo = t.icon;
          const tono = g.count === 0 ? 'is-clear' : t.urgent ? 'is-urgent' : 'is-pending';
          return (
            <button
              key={g.kind}
              type='button'
              className={`kpi-tile task-tile ${tono}${elegido === g.kind ? ' is-chosen' : ''}`}
              aria-pressed={elegido === g.kind}
              onClick={() => setElegido((actual) => (actual === g.kind ? null : g.kind))}
            >
              <span className='task-tile-head'>
                <IconoTipo size={16} />
                <ChevronRight size={15} />
              </span>
              <strong className='kpi-value'>{g.count}</strong>
              <span className='kpi-label'>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className='task-actions'>
        <div className='task-actions-head'>
          <h4>{tipo ? tipo.label : 'Próximas acciones prioritarias'}</h4>
          {tipo && (
            <button type='button' className='btn btn-outline-secondary btn-sm' onClick={() => setElegido(null)}>
              Ver las prioritarias
            </button>
          )}
        </div>
        {grupo && tipo ? (
          <>
            <Acciones items={grupo.items} empty={tipo.empty} />
            {tipo.href && grupo.count > grupo.items.length && (
              <Link href={tipo.href} className='task-see-all'>
                Ver los {grupo.count} en el listado
              </Link>
            )}
          </>
        ) : (
          <Acciones items={priority} empty='No hay pendientes en la plataforma.' />
        )}
      </div>
    </Panel>
  );
};

export default ManagementCenter;
