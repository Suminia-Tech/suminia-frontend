'use client';

import { useState } from 'react';
import { Modal } from 'reactstrap';

import { SITE_CONTACT } from '@/shared/config/site';
import { SiteIcon } from '@/shared/ui';

/* El acceso a contacto, fijo en la esquina. Ofrece solo los canales que existen:
   sin numero de WhatsApp en shared/config/site.ts, ese canal no aparece. */
export const ContactButton = () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button type='button' className='contact-button' aria-label='Contacto' onClick={() => setOpen(true)}>
        <SiteIcon name={SITE_CONTACT.whatsapp ? 'chat' : 'mail'} />
        <span aria-hidden='true'>Contacto</span>
      </button>
      <Modal isOpen={open} toggle={close} centered className='site-ui site-dialog' labelledBy='contact-title'>
        <button type='button' className='site-dialog-close' aria-label='Cerrar' onClick={close}>
          <SiteIcon name='close' />
        </button>
        <h2 id='contact-title'>Contacto</h2>
        <p>Escríbenos si necesitas ayuda con un producto, tu cuenta o el registro de tu empresa.</p>
        <ul className='site-dialog-list'>
          <li>
            <div>
              <h3>Correo electrónico</h3>
              <p>{SITE_CONTACT.email}</p>
            </div>
            <a className='site-btn is-secondary' href={`mailto:${SITE_CONTACT.email}`}>
              Escribir
            </a>
          </li>
          {SITE_CONTACT.whatsapp && (
            <li>
              <div>
                <h3>WhatsApp Business</h3>
                <p>+{SITE_CONTACT.whatsapp}</p>
              </div>
              <a
                className='site-btn is-secondary'
                href={`https://wa.me/${SITE_CONTACT.whatsapp}`}
                target='_blank'
                rel='noopener noreferrer'
              >
                Escribir
              </a>
            </li>
          )}
        </ul>
      </Modal>
    </>
  );
};

export default ContactButton;
