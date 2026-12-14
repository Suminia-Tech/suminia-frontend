'use client';

import { useState } from 'react';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';

import type { ArticleDraft } from '../../../hooks/useArticleDraft';
import { usePublishArticleMutation } from '../../../api/blogApi';

/* Publicar ahora o en una fecha. Antes de publicar se guarda lo pendiente:
   se publica el borrador del servidor, y sin esto saldria sin lo ultimo que
   se escribio.

   Si falta algo para publicar —titulo, resumen, portada—, el backend lo dice
   campo por campo y se lista aqui. */

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  draft: ArticleDraft;
  articleId: string;
}

/* datetime-local trabaja en la hora del equipo, sin zona. */
const toLocalInput = (date: Date): string => {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const PublishModal = ({ isOpen, onClose, draft, articleId }: PublishModalProps) => {
  const [publish, { isLoading }] = usePublishArticleMutation();
  const [when, setWhen] = useState<'now' | 'schedule'>('now');
  const [date, setDate] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const [minDate, setMinDate] = useState('');
  const live = draft.meta.status === 'published';

  const chooseSchedule = () => {
    setWhen('schedule');
    setMinDate(toLocalInput(new Date(Date.now() + 5 * 60 * 1000)));
  };

  const close = () => {
    setProblems([]);
    setWhen('now');
    onClose();
  };

  const confirm = async () => {
    setProblems([]);
    if (when === 'schedule' && (!date || new Date(date).getTime() <= Date.now())) {
      setProblems(['Elige una fecha y hora futuras.']);
      return;
    }

    setBusy(true);
    const saved = await draft.flush();
    if (!saved) {
      setBusy(false);
      setProblems([draft.error ?? 'Guarda el borrador antes de publicar.']);
      return;
    }

    try {
      const { data } = await publish({
        id: articleId,
        publishAt: when === 'schedule' ? new Date(date).toISOString() : null,
      }).unwrap();
      draft.applyServer(data);
      close();
    } catch (failure) {
      const fields = Object.values(extractFieldErrors(failure)).filter(
        (message): message is string => Boolean(message),
      );
      setProblems(
        fields.length > 0
          ? fields
          : [extractErrorMessage(failure, 'No fue posible publicar el artículo.')],
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal className='add-address-modal blog-publish-modal' centered isOpen={isOpen} toggle={close}>
      <ModalHeader toggle={close}></ModalHeader>
      <ModalBody>
        <div className='box-head'>
          <h3>{live ? 'Actualizar la publicación' : 'Publicar el artículo'}</h3>
        </div>
        <p className='font-light'>
          {live
            ? 'La versión en línea se reemplaza por el borrador actual. La fecha de publicación se conserva.'
            : 'El borrador actual pasa a ser la versión que ve la web.'}
        </p>

        <div className='blog-publish-options' role='radiogroup' aria-label='Cuándo publicar'>
          <label className='blog-check'>
            <input
              type='radio'
              className='form-check-input'
              name='blog-publish-when'
              checked={when === 'now'}
              onChange={() => setWhen('now')}
            />
            <span>{live ? 'Actualizar ahora' : 'Publicar ahora'}</span>
          </label>
          <label className='blog-check'>
            <input
              type='radio'
              className='form-check-input'
              name='blog-publish-when'
              checked={when === 'schedule'}
              onChange={chooseSchedule}
            />
            <span>Programar para una fecha</span>
          </label>
          {when === 'schedule' && (
            <input
              type='datetime-local'
              className='form-control'
              min={minDate}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              aria-label='Fecha y hora de publicación'
            />
          )}
        </div>

        {problems.length > 0 && (
          <div className='alert alert-danger mt-3 mb-0'>
            {problems.length === 1 ? (
              problems[0]
            ) : (
              <>
                Falta completar lo siguiente:
                <ul className='blog-problem-list'>
                  {problems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </ModalBody>
      <ModalFooter>
        <button type='button' className='btn btn-outline-secondary' onClick={close}>
          Cancelar
        </button>
        <button
          type='button'
          className='btn btn-primary'
          disabled={busy || isLoading}
          onClick={() => void confirm()}
        >
          {busy || isLoading
            ? 'Publicando...'
            : when === 'schedule'
              ? 'Programar'
              : live
                ? 'Actualizar'
                : 'Publicar'}
        </button>
      </ModalFooter>
    </Modal>
  );
};

export default PublishModal;
