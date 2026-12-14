'use client';

import { getStatusClassName, getStatusLabel } from '../../lib/organizationStatus';
import type { OrganizationStatus } from '../../model/organization.types';

/* `label` precisa el estado donde el contexto lo permite: en el Resumen, una
   empresa pendiente esta llenando su registro o esperando la validacion, y
   "Pendiente" a secas no dice cual de las dos. */
const StatusBadge = ({ status, label }: { status: OrganizationStatus; label?: string }) => (
  <span className={`badge ${getStatusClassName(status)}`}>{label ?? getStatusLabel(status)}</span>
);

export default StatusBadge;
