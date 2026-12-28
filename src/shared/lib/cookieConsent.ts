/* Las preferencias de cookies de quien visita el sitio. Vive en shared/lib
   junto a tokenStorage para que el acceso a localStorage siga concentrado en un
   solo sitio.

   Es una preferencia del navegador, no de la cuenta: no se borra al cerrar
   sesion ni viaja al backend.

   Las necesarias no se preguntan: sin ellas no hay sesion ni carrito. Lo que se
   guarda es la decision sobre las de analisis:
     'all'       las acepta
     'essential' solo las necesarias
   El aviso anterior guardaba 'true' con un unico boton, "Entendido", que no
   preguntaba por las de analisis. Por eso ese valor no cuenta como aceptacion y
   el aviso nuevo se muestra una vez. */

const CONSENT_KEY = 'cookieConsent';

export type CookieChoice = 'all' | 'essential';

const listeners = new Set<() => void>();
const panelListeners = new Set<() => void>();

/* Con el almacenamiento bloqueado la decision dura lo que la pagina: sin esto
   el aviso no se podria cerrar. */
let inMemory: CookieChoice | null = null;

const read = (): CookieChoice | null => {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === 'all' || value === 'essential' ? value : inMemory;
  } catch {
    return inMemory;
  }
};

export const cookieConsent = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** La decision, o null si todavia no se ha tomado. */
  getChoice: read,

  /** Lo que tiene que consultar cualquier herramienta de analisis antes de cargar. */
  allowsAnalytics: (): boolean => read() === 'all',

  setChoice(choice: CookieChoice): void {
    inMemory = choice;
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Queda en memoria, y el aviso volvera a salir en la proxima visita.
    }
    listeners.forEach((listener) => listener());
  },

  /** "Configurar cookies" en el pie abre la ventana que monta el aviso. */
  openPreferences: () => panelListeners.forEach((listener) => listener()),
  onOpenPreferences(listener: () => void): () => void {
    panelListeners.add(listener);
    return () => {
      panelListeners.delete(listener);
    };
  },
};
