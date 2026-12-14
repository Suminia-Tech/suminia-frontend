/* Una empresa solo opera cuando Suminia la ha verificado.

   Vive en shared porque lo necesitan varios modulos y ninguno puede importar a
   otro. Es solo comodidad: quien decide es ActiveOrganizationGuard en el
   backend, que responde 403 con el mismo criterio.

   Un estado nulo identifica al personal interno de Suminia, que no pertenece a
   ninguna empresa y no queda limitado. */
export const canOperate = (organizationStatus: string | null | undefined): boolean =>
  organizationStatus == null || organizationStatus === 'ACTIVE';

/* Preparar el catalogo no espera la aprobacion: una empresa pendiente ya
   puede crear sus productos como borradores, que no salen en el catalogo.
   Enviarlos a revision si la espera (canOperate). Es el criterio de
   PreparingOrganizationGuard en el backend. */
export const canPrepareCatalog = (organizationStatus: string | null | undefined): boolean =>
  canOperate(organizationStatus) || organizationStatus === 'PENDING';
