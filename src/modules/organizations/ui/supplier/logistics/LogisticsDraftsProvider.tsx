'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type {
  CoverageForm,
  DeliveryTimesForm,
  RatesForm,
  ScheduleForm,
} from '../../../lib/logistics';
import type { LogisticsBlock } from '../../../model/logistics.types';

/* Lo que el proveedor edito y aun no guardo, por bloque.

   Vive en el layout de /logistics y no en cada pantalla: al pasar de
   Cobertura a Tarifas para crear una regla con un grupo nuevo, lo escrito en
   Cobertura sigue ahi al volver. El simulador de la pantalla principal
   prueba estos borradores. Al guardar un bloque se descarta el suyo.

   No se persiste en el navegador: un borrador olvidado de ayer, mezclado con
   lo que otro usuario guardo hoy, confundiria mas de lo que ayuda. Para no
   perderlo sin querer, cerrar o recargar la pestaña con borradores pide
   confirmacion. */

export interface LogisticsDrafts {
  coverage?: CoverageForm;
  rates?: RatesForm;
  deliveryTimes?: DeliveryTimesForm;
  schedule?: ScheduleForm;
}

interface DraftsContext {
  drafts: LogisticsDrafts;
  setDraft: <K extends LogisticsBlock>(block: K, value: LogisticsDrafts[K] | undefined) => void;
}

const Context = createContext<DraftsContext | null>(null);

export const LogisticsDraftsProvider = ({ children }: { children: ReactNode }) => {
  const [drafts, setDrafts] = useState<LogisticsDrafts>({});

  const setDraft = useCallback<DraftsContext['setDraft']>((block, value) => {
    setDrafts((actual) => {
      if (value === undefined) {
        if (!(block in actual)) return actual;
        const { [block]: _quitado, ...resto } = actual;
        return resto;
      }
      return { ...actual, [block]: value };
    });
  }, []);

  const pendientes = Object.keys(drafts).length > 0;
  useEffect(() => {
    if (!pendientes) return;
    const avisar = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [pendientes]);

  const value = useMemo(() => ({ drafts, setDraft }), [drafts, setDraft]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
};

export const useLogisticsDrafts = (): DraftsContext => {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('useLogisticsDrafts requiere LogisticsDraftsProvider');
  return ctx;
};

export default LogisticsDraftsProvider;
