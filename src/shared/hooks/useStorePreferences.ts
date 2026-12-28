'use client';

import { useSyncExternalStore } from 'react';

import { uiPreferences } from '@/shared/lib/uiPreferences';

/* Las dos preferencias de la tienda que comparten la cabecera y el catalogo:
   viven en modulos distintos y no se pueden pasar por props. El servidor no ve
   localStorage, asi que pinta los valores por omision y el navegador los
   corrige al hidratar sin desajustarla. */

export const useDeliveryLocationId = (): string =>
  useSyncExternalStore(
    uiPreferences.subscribe,
    () => uiPreferences.getDeliveryLocationId(),
    () => '',
  );

export const useVisitorCity = (): string =>
  useSyncExternalStore(
    uiPreferences.subscribe,
    () => uiPreferences.getVisitorCity(),
    () => '',
  );

export const usePricesWithTax = (): boolean =>
  useSyncExternalStore(
    uiPreferences.subscribe,
    () => uiPreferences.isPricesWithTax(),
    () => false,
  );
