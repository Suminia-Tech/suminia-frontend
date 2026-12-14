import type { RoleName, User } from '../model/auth.types';

/* Cada rol pertenece a un area del sitio, y el area es el primer segmento de la
   URL: /supplier, /buyer, /admin. Tenerlo en la ruta es lo que permite que
   cada layout monte su propio chasis sin preguntar quien eres — el rol ya viene
   decidido por donde estas parado.

   Esta es la unica traduccion rol -> area del proyecto. Si aparece un rol nuevo
   se agrega aqui y todo lo demas sigue funcionando. */

export type Area = 'supplier' | 'buyer' | 'admin';

const AREA_BY_ROLE: Record<RoleName, Area> = {
  superuser: 'admin',
  admin: 'admin',
  supplier_admin: 'supplier',
  supplier_operator: 'supplier',
  buyer_admin: 'buyer',
  buyer_operator: 'buyer',
  /* Escribe el blog desde el panel del personal interno, pero solo ve eso:
     el menu le esconde lo demas y el backend le cierra el resto de rutas. */
  blog_editor: 'admin',
};

const roleNames = (user: User | null | undefined): RoleName[] => {
  const roles = user?.roles;
  if (!Array.isArray(roles)) return [];

  return roles
    .map((role) => (typeof role === 'string' ? role : role?.name))
    .filter((name): name is RoleName => Boolean(name && name in AREA_BY_ROLE));
};

/** Area a la que pertenece el usuario, o null si no tiene un rol reconocido. */
export const getUserArea = (user: User | null | undefined): Area | null => {
  const [first] = roleNames(user);
  return first ? AREA_BY_ROLE[first] : null;
};

/** Comprueba si el usuario puede estar en un area. */
export const belongsToArea = (user: User | null | undefined, area: Area): boolean =>
  getUserArea(user) === area;

/* A donde cae cada quien al iniciar sesion.

   El comprador se queda en la tienda, que es la misma que ve un visitante: la
   cabecera con su buscador, sus categorias y su carrito, el banner y el
   catalogo. Lo unico que cambia al entrar es que, si su empresa esta aprobada,
   aparecen los precios. Mandarlo a un area propia le quitaba justo eso —el
   chasis del area no monta la fila de tienda— y lo dejaba con una pantalla
   parecida a la del proveedor, que es un panel de trabajo y no un sitio donde
   comprar.

   El proveedor y el personal de Suminia si tienen area propia: lo suyo es
   administrar, no navegar.

   Sin rol reconocido tambien se queda en la portada: es preferible a mandarlo a
   un area donde la guarda lo va a rebotar. */
export const getHomePath = (user: User | null | undefined): string => {
  /* El editor del blog no tiene otra cosa que hacer en el area: su portada
     es la lista de articulos. */
  const names = roleNames(user);
  if (names.length > 0 && names.every((name) => name === 'blog_editor')) return '/admin/blog';

  const area = getUserArea(user);
  return area === 'supplier' || area === 'admin' ? `/${area}` : '/';
};

/* La cuenta de cada quien. Existe para las tres areas, tambien para el
   comprador, que no tiene panel propio pero si empresa, equipo y perfil que
   consultar.

   Sin ella el menu de la cabecera mandaba a `getHomePath`, que para el
   comprador es la portada: pulsar "Mi cuenta" recargaba la tienda y parecia que
   el enlace estuviera roto. */
export const getAccountPath = (user: User | null | undefined): string | null => {
  const area = getUserArea(user);
  return area ? `/${area}/account` : null;
};
