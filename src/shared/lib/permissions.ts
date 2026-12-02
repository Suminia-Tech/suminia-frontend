/* Comprobacion de permisos como funcion pura. Vive en shared porque la
   necesitan todos los modulos, y no puede vivir en modules/auth porque un
   modulo no importa otro modulo.

   La lista de permisos la entrega el backend en el login, ya aplanada a partir
   de los roles del usuario. Cada pantalla lee el usuario del store con
   useAppSelector y lo pasa aqui.

   El superusuario puede todo, sin mirar la lista. Sus permisos salen de la
   tabla de la base, y un permiso nuevo no llega a ella hasta que alguien
   siembra: mientras tanto el boton desaparecia para quien deberia verlo todo.
   Es la misma regla que aplica PermissionGuard en el backend, que lo deja
   pasar por el nombre del rol. */

type RoleRef = string | { name: string };

export interface Grantee {
  roles?: readonly RoleRef[];
  permissions?: readonly string[];
}

const roleName = (role: RoleRef): string => (typeof role === 'string' ? role : role.name);

export const isSuperuser = (user: Grantee | null | undefined): boolean =>
  user?.roles?.some((role) => roleName(role) === 'superuser') ?? false;

export const hasPermission = (user: Grantee | null | undefined, required: string): boolean =>
  isSuperuser(user) || (user?.permissions?.includes(required) ?? false);

export const hasAnyPermission = (
  user: Grantee | null | undefined,
  required: readonly string[],
): boolean => required.some((permission) => hasPermission(user, permission));
