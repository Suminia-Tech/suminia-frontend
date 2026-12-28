import { SITE_PATHS } from '@/shared/config/site';
import type { SiteIconName } from '@/shared/lib/siteIcons';

import type { InitiativeId } from '../model/site.types';

/* Los textos del sitio publico que se repiten en mas de una pagina. */

export interface Initiative {
  id: InitiativeId;
  icon: SiteIconName;
  name: string;
  shortName: string;
  description: string;
  color: string;
}

/* Iniciativas proyectadas: ninguna esta disponible, y cada ventana lo dice. */
export const ECOSYSTEM: readonly Initiative[] = [
  {
    id: 'circular',
    icon: 'circular',
    name: 'Suminia Circular',
    shortName: 'Circular',
    description:
      'Facilitar la rotación de excedentes de inventario entre organizaciones de salud para reducir pérdidas por vencimiento.',
    color: '#5fe3b4',
  },
  {
    id: 'education',
    icon: 'education',
    name: 'Suminia Educación',
    shortName: 'Educación',
    description:
      'Ofrecer formación y actualización a quienes trabajan en el sector salud, con cursos sobre compras, calidad y tecnología.',
    color: '#ffd166',
  },
  {
    id: 'tech',
    icon: 'tech',
    name: 'Suminia Tech',
    shortName: 'Tech',
    description:
      'Ayudar a los proveedores a crear tiendas en línea, conectar sus catálogos con Suminia y automatizar procesos comerciales.',
    color: '#a9c4ff',
  },
  {
    id: 'insights',
    icon: 'insights',
    name: 'Suminia Insights',
    shortName: 'Insights',
    description:
      'Analizar búsquedas y tendencias de compra para detectar necesidades de abastecimiento y nuevas oportunidades de mercado.',
    color: '#5fdcf2',
  },
];

export const ECOSYSTEM_LEAD =
  'Mucho más que un marketplace. Conoce las cuatro iniciativas que proyectamos para el sector salud.';

export type GuideAudience = 'buyer' | 'supplier';

export interface Guide {
  tab: string;
  title: string;
  action: string;
  href: string;
  steps: { icon: SiteIconName; title: string; text: string }[];
}

export const GUIDES: Record<GuideAudience, Guide> = {
  buyer: {
    tab: 'Compradores',
    title: 'Cómo acceder al catálogo institucional',
    action: 'Crear cuenta de comprador',
    href: SITE_PATHS.registerBuyer,
    steps: [
      { icon: 'account', title: 'Crea tu cuenta', text: 'Elige «Quiero comprar» y registra tu correo.' },
      {
        icon: 'document',
        title: 'Completa tu perfil',
        text: 'Indica si compras como profesional o para una organización. Adjunta los documentos solicitados.',
      },
      {
        icon: 'shield',
        title: 'Verificación',
        text: 'Suminia revisa tus datos y te informa el resultado de la verificación.',
      },
      {
        icon: 'cart',
        title: 'Haz tu pedido',
        text: 'Una vez aprobado el perfil, consulta precios y condiciones. Agrega productos al carrito y confirma.',
      },
    ],
  },
  supplier: {
    tab: 'Proveedores',
    title: 'Cómo vender en Suminia',
    action: 'Quiero ser proveedor',
    href: SITE_PATHS.registerSupplier,
    steps: [
      {
        icon: 'company',
        title: 'Registra tu empresa',
        text: 'Elige «Quiero ser proveedor» y registra los datos de tu empresa.',
      },
      {
        icon: 'document',
        title: 'Completa tu perfil',
        text: 'Adjunta los documentos de la empresa para que Suminia los revise.',
      },
      {
        icon: 'box',
        title: 'Carga tu portafolio',
        text: 'Incluye fichas técnicas, precios y condiciones de entrega para la revisión de cada producto.',
      },
      {
        icon: 'cart',
        title: 'Gestiona pedidos',
        text: 'Cuando Suminia apruebe los productos, recibe las órdenes de compra y envía directamente al comprador.',
      },
    ],
  },
};

/* Lo que Suminia comprueba antes de publicar. */
export const REVIEW_STEPS: { icon: SiteIconName; title: string; text: string }[] = [
  {
    icon: 'company',
    title: 'Validación de proveedores',
    text: 'Confirmamos la información de la empresa.',
  },
  {
    icon: 'document',
    title: 'Revisión documental',
    text: 'Comprobamos los documentos que la respaldan.',
  },
  {
    icon: 'box',
    title: 'Revisión de cada producto',
    text: 'Ficha técnica, presentación y condiciones de entrega.',
  },
];

export const PROMISES: { icon: SiteIconName; text: string }[] = [
  { icon: 'shield', text: 'Proveedores verificados' },
  { icon: 'lock', text: 'Precios para cuentas verificadas' },
  { icon: 'distributor', text: 'Seguimiento de pedidos' },
];
