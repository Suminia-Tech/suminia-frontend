'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { Modal } from 'reactstrap';

import { DATA_POLICY_PATH } from '@/shared/config/legal';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { isEmail } from '@/shared/lib/validators';
import { SiteIcon } from '@/shared/ui';

import { useRegisterEcosystemInterestMutation } from '../../api/siteApi';
import { ECOSYSTEM, type Initiative } from '../../lib/content';
import type { InitiativeId } from '../../model/site.types';

/* "Me interesa": deja el correo para recibir novedades de una iniciativa que
   todavia no existe, y lo dice antes de pedir nada. La confirmacion solo sale
   cuando el backend respondio que lo recibio. */

const InterestForm = ({ initiative, onClose }: { initiative: Initiative; onClose: () => void }) => {
  const [send, { isLoading, isSuccess }] = useRegisterEcosystemInterestMutation();
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; consent?: string; general?: string }>({});
  const emailInput = useRef<HTMLInputElement>(null);
  const consentInput = useRef<HTMLInputElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!email.trim()) next.email = 'Ingresa tu correo electrónico.';
    else if (!isEmail(email.trim()))
      next.email = 'El correo no tiene un formato válido. Ejemplo: compras@institucion.com';
    if (!consent) next.consent = 'Autoriza el uso de tu correo para continuar.';
    setErrors(next);
    if (next.email) return emailInput.current?.focus();
    if (next.consent) return consentInput.current?.focus();

    try {
      await send({ initiative: initiative.id, email: email.trim(), consent: true }).unwrap();
    } catch (error) {
      setErrors({
        general: extractErrorMessage(error, 'No fue posible registrar tu correo. Intenta de nuevo en unos minutos.'),
      });
    }
  };

  if (isSuccess) {
    return (
      <>
        <span className='site-dialog-orb is-done'>
          <SiteIcon name='check' />
        </span>
        <h2 id='interest-title'>Gracias por tu interés</h2>
        <p>Te avisaremos cuando tengamos novedades sobre {initiative.name}.</p>
        <div className='site-actions'>
          <button type='button' className='site-btn' onClick={onClose}>
            Cerrar
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <span className='site-dialog-orb' style={{ backgroundColor: initiative.color }}>
        <SiteIcon name={initiative.icon} />
      </span>
      <h2 id='interest-title'>{initiative.name}</h2>
      <p>{initiative.description}</p>
      <p className='site-dialog-note'>Esta iniciativa aún no está disponible.</p>
      <form onSubmit={submit} noValidate>
        <div className='site-field'>
          <label htmlFor='interest-email'>Correo electrónico</label>
          <input
            ref={emailInput}
            id='interest-email'
            type='email'
            autoComplete='email'
            value={email}
            aria-invalid={Boolean(errors.email)}
            aria-describedby='interest-email-error'
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: undefined, general: undefined }));
            }}
          />
          <p className='site-field-error' id='interest-email-error' role='alert'>
            {errors.email}
          </p>
        </div>
        <div className='site-field'>
          <label className='site-check'>
            <input
              ref={consentInput}
              type='checkbox'
              checked={consent}
              aria-invalid={Boolean(errors.consent)}
              aria-describedby='interest-consent-error'
              onChange={(event) => {
                setConsent(event.target.checked);
                setErrors((current) => ({ ...current, consent: undefined }));
              }}
            />
            <span className='site-check-box'>
              <SiteIcon name='check' />
            </span>
            <span>
              Autorizo el uso de mi correo para recibir novedades sobre esta iniciativa.{' '}
              <Link href={DATA_POLICY_PATH} target='_blank'>
                Ver política de datos
              </Link>
            </span>
          </label>
          <p className='site-field-error' id='interest-consent-error' role='alert'>
            {errors.consent}
          </p>
        </div>
        {errors.general && (
          <p className='site-field-error' role='alert'>
            {errors.general}
          </p>
        )}
        <div className='site-actions'>
          <button type='submit' className='site-btn' disabled={isLoading}>
            {isLoading ? 'Enviando...' : 'Quiero recibir información'}
          </button>
          <button type='button' className='site-btn is-secondary' onClick={onClose}>
            Volver
          </button>
        </div>
      </form>
    </>
  );
};

export const InterestDialog = ({
  initiativeId,
  onClose,
}: {
  initiativeId: InitiativeId | null;
  onClose: () => void;
}) => {
  const initiative = ECOSYSTEM.find((item) => item.id === initiativeId);

  return (
    <Modal
      isOpen={Boolean(initiative)}
      toggle={onClose}
      centered
      className='site-ui site-dialog'
      labelledBy='interest-title'
    >
      <button type='button' className='site-dialog-close' aria-label='Cerrar' onClick={onClose}>
        <SiteIcon name='close' />
      </button>
      {initiative && <InterestForm key={initiative.id} initiative={initiative} onClose={onClose} />}
    </Modal>
  );
};

export default InterestDialog;
