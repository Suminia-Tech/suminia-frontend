/* Contrato con el backend de Suminia (/auth/*). Es la frontera donde de verdad
   se rompen las cosas, asi que se tipa explicitamente en vez de dejar `any`. */

export type RoleName =
  | 'superuser'
  | 'admin'
  | 'supplier_admin'
  | 'supplier_operator'
  | 'buyer_admin'
  | 'buyer_operator'
  | 'blog_editor';

/* El backend devuelve los roles como objetos o como cadenas segun el endpoint,
   de modo que ambas formas se contemplan al leerlos. */
export type Role = RoleName | { name: RoleName };

export type OrganizationType = 'BUYER' | 'SUPPLIER';

export type OrganizationStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';

export interface User {
  id: string;
  name: string;
  email: string;
  roles?: Role[];
  /* El backend aplana en `permissions` los permisos de todos los roles del
     usuario y los envia en el login. Las pantallas los leen de aqui para
     decidir que acciones mostrar; el backend los vuelve a verificar. */
  permissions?: string[];
  /* La empresa del usuario. Nulo para el personal interno de Suminia
     (superuser, admin), que no pertenece a ninguna organizacion. */
  organizationId?: string | null;
  /* Estado de esa empresa. Permite saber si puede operar sin volver a
     consultarla, y es lo que decide si se ofrecen las acciones que el backend
     bloquea con ActiveOrganizationGuard. */
  organizationStatus?: OrganizationStatus | null;
  emailVerified?: boolean;
  /* La cuenta entro con una contrasena provisional que le enviamos por
     correo: hasta cambiarla no se le deja hacer nada mas. */
  mustChangePassword?: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  /* Indica que ya se leyo localStorage en el cliente. El estado arranca vacio
     para que el HTML del servidor y el del cliente coincidan, asi que sin esta
     bandera las pantallas privadas parpadean como "no autenticado". */
  hydrated: boolean;
  /* Mientras se cierra la sesion. Cerrar es instantaneo —se borra localStorage y
     ya— y sin esta bandera no hay nada que enseñar: la pantalla cambia de golpe
     y queda la duda de si se cerro. */
  loggingOut: boolean;
}

/* --- Peticiones --- */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  organizationType: OrganizationType;
  taxId: string;
  legalName: string;
  organizationName: string;
  organizationEmail: string;
  organizationPhone: string;
  organizationAddress: string;
  /* Solo del comprador. */
  legalNature?: string;
  buyerActivity?: string;
  ipsSector?: string;
  activityOther?: string;
  bankName?: string;
  bankAccountNumber?: string;
  city: string;
  department: string;
  name: string;
  email: string;
  password: string;
}

export interface ResetPasswordRequest {
  token: string;
  /* El DTO del backend espera "password", no "newPassword": el pipe corre con
     forbidNonWhitelisted, de modo que el nombre antiguo daba 422. */
  password: string;
}

/* --- Respuestas --- */

/** El backend envuelve todo en { data, message }. */
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export type LoginResponse = ApiResponse<Session>;
/* /auth/profile devuelve el usuario directamente en `data`, no anidado bajo
   `user` como hace el login. */
export type ProfileResponse = ApiResponse<User>;
