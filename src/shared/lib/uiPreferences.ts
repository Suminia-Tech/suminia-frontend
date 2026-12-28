/* Preferencias de interfaz que sobreviven a la recarga.

   Junto a tokenStorage y cookieConsent, es de los pocos sitios del proyecto que
   tocan localStorage. No guarda nada del negocio: solo como quiere cada quien
   ver la pantalla, de modo que perderlo no rompe nada.

   Todo va envuelto en try/catch porque en modo privado, o con el almacenamiento
   bloqueado, leer o escribir lanza en vez de devolver null. */

const SIDEBAR_COLLAPSED_KEY = 'ui.sidebarCollapsed';
const DELIVERY_LOCATION_KEY = 'ui.deliveryLocationId';
const VISITOR_CITY_KEY = 'ui.visitorCity';
/* Con IVA o sin el vive en memoria y no en localStorage: la visualizacion
   predeterminada es sin IVA, y cada visita empieza en ella. */
let pricesWithTax = false;

const isBrowser = () => typeof window !== 'undefined';

/* Quien esta mirando la preferencia. Hace falta para que los componentes puedan
   leerla con useSyncExternalStore, que es la forma de consumir algo que solo
   existe en el cliente sin desajustar la hidratacion: el servidor recibe su
   propia instantanea y el navegador la suya, sin efectos de por medio. */
const listeners = new Set<() => void>();

const read = (key: string): string | null => {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null): void => {
  if (!isBrowser()) return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* Sin almacenamiento la preferencia dura lo que la sesion, que es
       preferible a tumbar la pantalla por un ajuste cosmetico. */
  }
  listeners.forEach((listener) => listener());
};

export const uiPreferences = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  isSidebarCollapsed(): boolean {
    if (!isBrowser()) return false;

    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  },

  setSidebarCollapsed(collapsed: boolean): void {
    if (!isBrowser()) return;

    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {
      /* Sin almacenamiento la preferencia dura lo que la sesion, que es
         preferible a tumbar la pantalla por un ajuste cosmetico. */
    }

    listeners.forEach((listener) => listener());
  },

  /* La sede a la que se entregaria, elegida en la cabecera. El catalogo calcula
     con ella el envio y la entrega. Si deja de ser de la empresa —otra cuenta
     en el mismo navegador—, el selector vuelve a la predeterminada. */
  getDeliveryLocationId(): string {
    return read(DELIVERY_LOCATION_KEY) ?? '';
  },

  setDeliveryLocationId(id: string): void {
    write(DELIVERY_LOCATION_KEY, id || null);
  },

  /* La ciudad que indica un visitante sin sesion en la cabecera. No es una sede
     —esas son de la empresa y salen del backend—, solo la ciudad. */
  getVisitorCity(): string {
    return read(VISITOR_CITY_KEY) ?? '';
  },

  setVisitorCity(city: string): void {
    write(VISITOR_CITY_KEY, city || null);
  },

  /* Los precios del catalogo con IVA o sin el. Sin IVA por omision: asi
     compara un area de compras, y asi se cotiza. Dura lo que la pagina. */
  isPricesWithTax(): boolean {
    return pricesWithTax;
  },

  setPricesWithTax(withTax: boolean): void {
    pricesWithTax = withTax;
    listeners.forEach((listener) => listener());
  },
};
