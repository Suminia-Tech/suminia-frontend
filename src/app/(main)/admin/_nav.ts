import {
  Activity,
  Briefcase,
  CheckSquare,
  Clock,
  Clipboard,
  CreditCard,
  DollarSign,
  Edit3,
  BarChart2,
  Home,
  PieChart,
  Settings,
  Package,
  ShoppingBag,
  Tag,
  Truck,
} from 'react-feather';

import { CREDIT_AVAILABLE } from '@/shared/config/features';

import type { SidebarGroup } from '../_shell/sidebar.types';

/* Navegacion del personal interno de Suminia.

   Pasa a panel lateral, el mismo chasis del proveedor. Estaba en barra
   superior, y con ella cada pantalla repetia su nombre tres veces —en el menu,
   en la franja de migas del tema y en su propio titulo— sin que el conjunto
   dijera nunca que mas hay en el area.

   Agrupada por lo que es cada cosa, no por lo que toca. "Operacion" es lo que
   se mira todos los dias; "Empresas" es el trabajo que le da sentido al area
   —aprobar a quien entra—; el catalogo es el vocabulario del marketplace.

   Sin "Mi empresa" ni "Mi equipo": el personal interno no pertenece a ninguna
   organizacion, de modo que esas secciones no tienen a que referirse. */
export const ADMIN_SIDEBAR: SidebarGroup[] = [
  {
    label: 'Operación',
    icon: Activity,
    defaultOpen: true,
    items: [
      /* Primero, para el area comercial: como va el negocio. */
      {
        label: 'Indicadores',
        href: '/admin/insights',
        icon: BarChart2,
        permission: 'organization:list',
      },
      /* Con permiso aunque el backend no lo pida para leerlas: el area la
         comparte el editor del blog, que no tiene que ver la operacion. */
      { label: 'Resumen', href: '/admin', icon: Home, permission: 'organization:list' },
      {
        label: 'Pedidos',
        href: '/admin/orders',
        icon: Clipboard,
        permission: 'organization:list',
      },
      /* Lo que paso y quien lo hizo: la auditoria de toda la plataforma. */
      {
        label: 'Historial de actividad',
        href: '/admin/activity',
        icon: Clock,
        permission: 'organization:list',
      },
    ],
  },
  {
    /* El dinero: lo maneja finanzas. Primero lo que espera a alguien —el
       tablero y los pagos por verificar—, despues lo que se le paga a los
       proveedores y lo que se le fia a los compradores, y al final las
       reglas. Configuracion y liquidaciones piden finance:manage; quien solo
       verifica pagos ve lo suyo. */
    label: 'Finanzas',
    icon: DollarSign,
    defaultOpen: true,
    items: [
      {
        label: 'Resumen financiero',
        href: '/admin/finance',
        icon: PieChart,
        permission: 'payment:verify',
      },
      {
        label: 'Pagos',
        href: '/admin/finance/payments',
        icon: CreditCard,
        permission: 'payment:verify',
        /* Las bandejas van en pestañas dentro de la pantalla. */
        matches: [
          '/admin/finance/to-invoice',
          '/admin/finance/claims',
          '/admin/finance/refunds',
          '/admin/finance/invoices',
          '/admin/finance/overdue',
        ],
      },
      {
        label: 'Liquidaciones',
        href: '/admin/finance/payouts',
        icon: DollarSign,
        permission: 'finance:manage',
      },
      /* El credito a compradores llega a mediados de 2027. */
      ...(CREDIT_AVAILABLE
        ? [
            {
              label: 'Crédito',
              href: '/admin/finance/credit',
              icon: ShoppingBag,
              permission: 'payment:verify',
            },
          ]
        : []),
      {
        label: 'Configuración',
        href: '/admin/finance/settings',
        icon: Settings,
        permission: 'finance:manage',
      },
    ],
  },
  {
    /* Primero proveedores: son los que traen el catalogo, y sin catalogo el
       comprador aprobado no tiene que comprar. */
    label: 'Empresas',
    icon: Briefcase,
    items: [
      {
        label: 'Proveedores',
        href: '/admin/suppliers',
        icon: Truck,
        permission: 'organization:list',
      },
      {
        label: 'Compradores',
        href: '/admin/buyers',
        icon: ShoppingBag,
        permission: 'organization:list',
      },
    ],
  },
  {
    label: 'Productos',
    icon: Package,
    /* La revision primero: es trabajo que espera, las categorias son
       mantenimiento. */
    items: [
      {
        label: 'Revisión',
        href: '/admin/products',
        icon: CheckSquare,
        permission: 'product:approve',
      },
      { label: 'Categorías', href: '/admin/categories', icon: Tag, permission: 'category:update' },
    ],
  },
  {
    /* Lo que Suminia publica para atraer a quien todavia no compra. Los
       editores son una pestaña de la misma pantalla, solo del superusuario. */
    label: 'Contenido',
    icon: Edit3,
    items: [
      {
        label: 'Blog',
        href: '/admin/blog',
        icon: Edit3,
        permission: 'blog:list',
      },
    ],
  },
];
