import type { NotificationPriority } from '../model/notification.types';

/* Como se lee cada prioridad junto a la categoria del aviso. */
export const PRIORITY_LABEL: Record<NotificationPriority, string> = {
  CRITICAL: 'Crítica',
  HIGH: 'Alta',
  MEDIUM: 'Media',
  LOW: 'Baja',
};
