import type { CSSProperties } from 'react';

import type { SiteIconName } from '../lib/siteIcons';

/* El color, el icono y la foto de cada linea del catalogo en el sitio publico.

   Se enlazan con las categorias del backend por el slug: el nombre, la
   descripcion y el identificador siempre salen de la API, y aqui solo vive el
   aspecto. `label` y `description` son el respaldo mientras la API responde.

   Son seis porque la portada las pinta como seis nodos y seis paneles. Una
   categoria nueva del backend aparece igual en el menu, los filtros y el
   catalogo, con el icono generico, sin tocar este archivo. */
export type CategoryKey =
  | 'supplies'
  | 'lab'
  | 'equipment'
  | 'cleaning'
  | 'furniture'
  | 'medicines';

export interface CategoryTheme {
  key: CategoryKey;
  slug: string;
  icon: SiteIconName;
  label: string;
  /** El nombre corto, para los filtros y los anillos. */
  shortLabel: string;
  ringLabel: string;
  description: string;
  color: string;
  tint: string;
  image: string;
}

const image = (name: string) => `/assets/images/site/category-${name}.webp`;

export const CATEGORY_THEMES: readonly CategoryTheme[] = [
  {
    key: 'supplies',
    slug: 'insumos',
    icon: 'supplies',
    label: 'Insumos médicos y hospitalarios',
    shortLabel: 'Insumos médicos',
    ringLabel: 'Insumos médicos',
    description: 'Jeringas, agujas, guantes, gasas y vendajes',
    color: '#077fad',
    tint: '#e2f0f7',
    image: image('supplies'),
  },
  {
    key: 'lab',
    slug: 'diagnostico-laboratorio',
    icon: 'lab',
    label: 'Laboratorio y diagnóstico',
    shortLabel: 'Laboratorio',
    ringLabel: 'Diagnóstico',
    description: 'Reactivos, tubos, pruebas diagnósticas y consumibles',
    color: '#4b52b0',
    tint: '#e9eaf8',
    image: image('lab'),
  },
  {
    key: 'equipment',
    slug: 'equipos-medicos',
    icon: 'equipment',
    label: 'Equipos médicos',
    shortLabel: 'Equipos',
    ringLabel: 'Equipos médicos',
    description: 'Tensiómetros, termómetros, pulsioxímetros y fonendoscopios',
    color: '#0a7780',
    tint: '#def2f3',
    image: image('equipment'),
  },
  {
    key: 'cleaning',
    slug: 'desinfeccion',
    icon: 'cleaning',
    label: 'Limpieza y desinfección',
    shortLabel: 'Limpieza',
    ringLabel: 'Desinfección',
    description: 'Detergentes, desinfectantes y productos de limpieza hospitalaria',
    color: '#0a7358',
    tint: '#e0f3eb',
    image: image('cleaning'),
  },
  {
    key: 'furniture',
    slug: 'mobiliario',
    icon: 'furniture',
    label: 'Mobiliario hospitalario',
    shortLabel: 'Mobiliario',
    ringLabel: 'Mobiliario',
    description: 'Camas, camillas, carros y mesas auxiliares',
    color: '#3f5874',
    tint: '#e8eef4',
    image: image('furniture'),
  },
  {
    key: 'medicines',
    slug: 'medicamentos',
    icon: 'medicines',
    label: 'Medicamentos',
    shortLabel: 'Medicamentos',
    ringLabel: 'Medicamentos',
    description: 'Tabletas, cápsulas, jarabes, ampollas y soluciones farmacéuticas',
    color: '#a3521f',
    tint: '#fbeee3',
    image: image('medicines'),
  },
];

/** El aspecto de lo que no es una de las seis lineas. */
export const DEFAULT_CATEGORY_THEME = {
  icon: 'tag' as SiteIconName,
  color: '#077fad',
  tint: '#f1f6f9',
};

export const categoryThemeBySlug = (slug: string | undefined): CategoryTheme | undefined =>
  CATEGORY_THEMES.find((theme) => theme.slug === slug);

/** Los dos colores como variables, para que la hoja de estilos no los repita. */
export const categoryStyle = ({ color, tint }: { color: string; tint: string }): CSSProperties =>
  ({ '--c': color, '--f': tint }) as CSSProperties;
