import type { Icon } from 'react-feather';

/* Una subseccion de una entrada: Mi empresa > Documentos. Sin icono, porque
   cuelga de la de su padre. */
export interface SidebarSubItem {
  label: string;
  href: string;
  permission?: string;
}

export interface SidebarItem {
  label: string;
  href: string;
  icon: Icon;
  /* Esconde la entrada a quien no tiene el permiso: un operador no puede listar
     el equipo, de modo que ofrecersela solo le daria un 403. */
  permission?: string;
  /* Se despliegan debajo mientras se esta dentro de la entrada. La primera
     suele tener el mismo href que la entrada: es su portada. */
  children?: SidebarSubItem[];
  /* Otras rutas que tambien son esta entrada: las pestañas de una pantalla
     que viven cada una en su URL —Pagos: por facturar, reclamos—. Sin esto
     el menu no encenderia la entrada estando en ellas. */
  matches?: string[];
}

/* La navegacion va agrupada y no en una lista corrida: con ocho entradas
   seguidas no se distingue lo que es trabajo diario de lo que son ajustes, y el
   titulo del grupo lo resuelve sin gastar un clic. */
export interface SidebarGroup {
  label: string;
  /* El grupo se abre y se cierra como una fila mas del menu, y como tal
     lleva su icono. Es tambien lo unico que distingue un grupo de otro sin
     leer: con los grupos cerrados no se ve ninguna entrada. */
  icon: Icon;
  /* Abierto al entrar. Lo que se mira a diario empieza abierto; el resto,
     cerrado, para que el menu no sea una columna larga. El grupo de la
     pantalla actual se abre siempre, lo diga o no. */
  defaultOpen?: boolean;
  items: SidebarItem[];
}
