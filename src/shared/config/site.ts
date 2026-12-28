import { DATA_RESPONSIBLE } from './legal';

/* Los canales y las rutas del sitio publico.

   WhatsApp y las redes sociales van vacios hasta que Suminia confirme el numero
   y los perfiles: lo que esta vacio no se pinta, en lugar de publicar un enlace
   que no lleva a ninguna parte. Completarlos aqui los enciende en el pie y en
   la ventana de contacto. */
export const SITE_CONTACT = {
  email: DATA_RESPONSIBLE.email,
  city: 'Medellín, Colombia',
  /** Solo cifras y con indicativo: 573001234567. */
  whatsapp: '',
} as const;

export const SITE_SOCIAL: readonly {
  icon: 'linkedin' | 'instagram' | 'facebook';
  label: string;
  url: string;
}[] = [
  { icon: 'linkedin', label: 'LinkedIn', url: '' },
  { icon: 'instagram', label: 'Instagram', url: '' },
  { icon: 'facebook', label: 'Facebook', url: '' },
];

/* `register` se abre como ventana encima de la pagina actual: sus enlaces llevan
   `scroll={false}`, o Next desplaza la pagina hasta donde se monta la ventana. */
export const SITE_PATHS = {
  catalog: '/catalog',
  buyers: '/for-buyers',
  suppliers: '/for-suppliers',
  ecosystem: '/ecosystem',
  howItWorks: '/how-it-works',
  about: '/about',
  blog: '/blog',
  register: '/register',
  registerBuyer: '/register?type=buyer',
  registerSupplier: '/register?type=supplier',
} as const;
