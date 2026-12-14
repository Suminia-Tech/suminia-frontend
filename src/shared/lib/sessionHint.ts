/* La portada a la que va quien tiene sesion, en una cookie.

   La sesion vive en localStorage, que el servidor no ve: hasta hidratar, la
   raiz se pintaba como si no hubiera nadie y despues saltaba al area de cada
   quien. Con esta cookie el proxy redirige `/` antes de servir nada, y la
   cabecera sabe que no debe ofrecer "Iniciar sesión" mientras se lee la sesion.

   Solo guarda la ruta del area, nunca el token: no autoriza nada. Si alguien
   la altera, lo peor que pasa es que cae en un area cuya guarda lo devuelve,
   y al hidratar se reescribe con lo que diga la sesion real. */

export const SESSION_HOME_COOKIE = 'suminia_home';

const UN_MES = 60 * 60 * 24 * 30;

const isBrowser = () => typeof document !== 'undefined';

export const sessionHint = {
  save(home: string): void {
    if (!isBrowser()) return;
    document.cookie = `${SESSION_HOME_COOKIE}=${encodeURIComponent(home)}; path=/; max-age=${UN_MES}; samesite=lax`;
  },

  clear(): void {
    if (!isBrowser()) return;
    document.cookie = `${SESSION_HOME_COOKIE}=; path=/; max-age=0; samesite=lax`;
  },
};
