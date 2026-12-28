'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Modal } from 'reactstrap';

import { DATA_POLICY_PATH } from '../config/legal';
import { cookieConsent, type CookieChoice } from '../lib/cookieConsent';
import { SiteIcon } from './SiteIcon';

/* El aviso de cookies y la ventana donde se cambian las preferencias.

   Rechazar pesa lo mismo que aceptar: los dos botones son iguales y estan en la
   misma fila. Sale en la primera visita y vuelve desde "Configurar cookies" en
   el pie.

   Mientras se hidrata se da por decidido, para no pintar en el servidor un
   aviso que quien ya respondio veria aparecer y desaparecer. */

/** Lo que tarda en aparecer: primero se ve la pagina. */
const DELAY_MS = 1200;

export const CookieBar = () => {
  const choice = useSyncExternalStore<CookieChoice | null>(
    cookieConsent.subscribe,
    cookieConsent.getChoice,
    () => 'essential',
  );
  const [ready, setReady] = useState(false);
  const [configuring, setConfiguring] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const configure = () => {
    setAnalytics(cookieConsent.allowsAnalytics());
    setConfiguring(true);
  };
  useEffect(
    () =>
      cookieConsent.onOpenPreferences(() => {
        setAnalytics(cookieConsent.allowsAnalytics());
        setConfiguring(true);
      }),
    [],
  );

  const decide = (next: CookieChoice) => {
    cookieConsent.setChoice(next);
    setConfiguring(false);
  };
  const close = () => setConfiguring(false);

  return (
    <>
      {ready && choice === null && !configuring && (
        <section className='site-ui cookie-bar' aria-label='Aviso de cookies'>
          <p>
            Usamos cookies opcionales para analizar la navegación. Puedes cambiar tus preferencias en
            cualquier momento. <Link href={DATA_POLICY_PATH}>Política de tratamiento de datos</Link>
          </p>
          <div className='cookie-bar-actions'>
            <button type='button' className='site-btn is-plain' onClick={configure}>
              Configurar
            </button>
            <button type='button' className='site-btn is-secondary' onClick={() => decide('essential')}>
              Rechazar opcionales
            </button>
            <button type='button' className='site-btn is-secondary' onClick={() => decide('all')}>
              Aceptar todas
            </button>
          </div>
        </section>
      )}

      <Modal isOpen={configuring} toggle={close} centered className='site-ui site-dialog' labelledBy='cookie-title'>
        <button type='button' className='site-dialog-close' aria-label='Cerrar' onClick={close}>
          <SiteIcon name='close' />
        </button>
        <h2 id='cookie-title'>Preferencias de cookies</h2>
        <p>Puedes cambiar tus preferencias en cualquier momento.</p>
        <ul className='site-dialog-list'>
          <li>
            <div>
              <h3>Necesarias</h3>
              <p>Conservan la sesión, el carrito y tus preferencias. El sitio no funciona sin ellas.</p>
            </div>
            <span className='site-dialog-fixed'>Siempre activas</span>
          </li>
          <li>
            <div>
              <h3 id='cookie-analytics'>De análisis</h3>
              <p>Permiten conocer cómo se navega el sitio para mejorarlo. Son opcionales.</p>
            </div>
            <label className='site-switch'>
              <input
                type='checkbox'
                role='switch'
                aria-labelledby='cookie-analytics'
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
              />
              <span />
            </label>
          </li>
        </ul>
        <div className='site-actions'>
          <button
            type='button'
            className='site-btn'
            onClick={() => decide(analytics ? 'all' : 'essential')}
          >
            Guardar preferencias
          </button>
          <button type='button' className='site-btn is-secondary' onClick={() => decide('essential')}>
            Rechazar opcionales
          </button>
          <button type='button' className='site-btn is-secondary' onClick={() => decide('all')}>
            Aceptar todas
          </button>
        </div>
      </Modal>
    </>
  );
};

export default CookieBar;
