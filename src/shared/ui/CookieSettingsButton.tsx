'use client';

import { cookieConsent } from '../lib/cookieConsent';

/* "Configurar cookies" del pie. Aparte para que el pie siga siendo un
   componente de servidor. */
export const CookieSettingsButton = () => (
  <button type='button' onClick={cookieConsent.openPreferences}>
    Configurar cookies
  </button>
);

export default CookieSettingsButton;
