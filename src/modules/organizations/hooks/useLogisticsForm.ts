'use client';

import { useMemo } from 'react';

import { hasPermission } from '@/shared/lib/permissions';
import { useAppSelector } from '@/store/hooks';

import { sameValues } from '../lib/logistics';
import type { Logistics, LogisticsBlock } from '../model/logistics.types';
import { useLogisticsDrafts, type LogisticsDrafts } from '../ui/supplier/logistics/LogisticsDraftsProvider';
import { useOrganizationDetail } from './useOrganizationAdmin';

/* Las condiciones logisticas del proveedor de la sesion. */
export const useSupplierLogistics = () => {
  const user = useAppSelector((state) => state.auth.user);
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const organizationId = user?.organizationId ?? null;
  const query = useOrganizationDetail('supplier', organizationId as string, {
    skip: !organizationId,
  });
  const organization = query.data?.data;
  return {
    organizationId,
    organization,
    logistics: organization?.logistics ?? null,
    canEdit: hasPermission(user, 'organization:update'),
    isLoading: !hydrated || query.isLoading,
    isError: query.isError,
    error: query.error,
  };
};

/* El formulario de un bloque: el borrador si lo hay, y si no lo guardado.
   No tiene estado propio: cada cambio va al borrador, y si vuelve a
   coincidir con lo guardado el borrador se quita y deja de contar como
   pendiente. Asi, al guardar o al llegar lo guardado despues del primer
   render, el formulario lo sigue sin sincronizar nada. */
export const useLogisticsForm = <K extends LogisticsBlock>(
  block: K,
  logistics: Logistics | null,
  fromSaved: (l: Logistics | null) => NonNullable<LogisticsDrafts[K]>,
) => {
  const { drafts, setDraft } = useLogisticsDrafts();
  /* Memorizado: las reglas llevan una key para React que cambia en cada
     conversion. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const guardado = useMemo(() => fromSaved(logistics), [logistics]);
  const borrador = drafts[block] as NonNullable<LogisticsDrafts[K]> | undefined;
  const form = borrador ?? guardado;

  const setForm = (next: NonNullable<LogisticsDrafts[K]>) =>
    setDraft(block, sameValues(next, guardado) ? undefined : (next as LogisticsDrafts[K]));

  const discardDraft = () => setDraft(block, undefined);

  return { form, setForm, dirty: borrador !== undefined, discardDraft };
};
