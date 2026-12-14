'use client';

import { createContext, useContext, type ReactNode } from 'react';

/* Si el navegador llego con la cookie de sesion (ver shared/lib/sessionHint).
   La lee el layout raiz en el servidor y la reparte aqui, para que el primer
   pintado —el del servidor y el de la hidratacion, que tienen que coincidir—
   ya sepa que hay alguien dentro. */
const SessionHintContext = createContext(false);

export const SessionHintProvider = ({ value, children }: { value: boolean; children: ReactNode }) => (
  <SessionHintContext.Provider value={value}>{children}</SessionHintContext.Provider>
);

export const useSessionHint = (): boolean => useContext(SessionHintContext);
