'use client';

import { useState } from 'react';
import { Clock } from 'react-feather';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDateTime } from '@/shared/lib/dates';

import { useGetRevisionsQuery, useLazyGetRevisionQuery } from '../../../api/blogApi';
import type { ArticleContent } from '../../../model/blog.types';

/* Las versiones guardadas del borrador: una cada diez minutos de trabajo por
   persona, y una antes de cada restauracion. Se conservan las ultimas treinta.

   Restaurar no borra nada: lo que habia pasa a ser una version mas, de modo
   que restaurar por error se deshace restaurando otra vez. */

interface RevisionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  articleId: string;
  onRestore: (snapshot: ArticleContent) => Promise<boolean>;
}

const excerptOf = (html: string): string =>
  html
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 280);

export const RevisionsModal = ({ isOpen, onClose, articleId, onRestore }: RevisionsModalProps) => {
  const { data, isFetching, isError, error } = useGetRevisionsQuery(articleId, {
    skip: !isOpen,
    refetchOnMountOrArgChange: true,
  });
  const [loadRevision, revision] = useLazyGetRevisionQuery();
  const [selected, setSelected] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const revisions = data?.data ?? [];
  const detail = selected && revision.data?.data.id === selected ? revision.data.data : null;

  const close = () => {
    setSelected(null);
    onClose();
  };

  const restore = async () => {
    if (!detail) return;
    setRestoring(true);
    const ok = await onRestore(detail.snapshot);
    setRestoring(false);
    if (ok) close();
  };

  return (
    <Modal className='add-address-modal blog-revisions-modal' centered scrollable isOpen={isOpen} toggle={close}>
      <ModalHeader toggle={close}></ModalHeader>
      <ModalBody>
        <div className='box-head'>
          <h3>Versiones anteriores</h3>
        </div>
        <p className='font-light'>
          Restaurar una versión reemplaza el borrador actual, que queda guardado como una
          versión más. Lo publicado no cambia hasta que vuelvas a publicar.
        </p>

        {isFetching && revisions.length === 0 ? (
          <p className='font-light'>Cargando las versiones...</p>
        ) : isError ? (
          <div className='alert alert-danger'>
            {extractErrorMessage(error, 'No fue posible cargar las versiones.')}
          </div>
        ) : revisions.length === 0 ? (
          <p className='font-light'>
            Todavía no hay versiones anteriores. Se guarda una cada diez minutos de trabajo.
          </p>
        ) : (
          <ul className='blog-revision-list'>
            {revisions.map((item) => (
              <li key={item.id}>
                <button
                  type='button'
                  className={selected === item.id ? 'is-selected' : undefined}
                  onClick={() => {
                    setSelected(item.id);
                    void loadRevision({ id: articleId, revisionId: item.id });
                  }}
                >
                  <Clock size={15} />
                  <span>
                    <strong>{formatDateTime(item.createdAt)}</strong>
                    <small className='font-light d-block'>
                      {item.savedByName} · {item.title || 'Sin título'}
                    </small>
                  </span>
                </button>
                {selected === item.id && (
                  <div className='blog-revision-detail'>
                    {detail ? (
                      <>
                        <strong>{detail.snapshot.title || 'Sin título'}</strong>
                        <p className='font-light'>
                          {excerptOf(detail.snapshot.html) || 'Sin contenido.'}
                        </p>
                      </>
                    ) : (
                      <p className='font-light'>Cargando...</p>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </ModalBody>
      <ModalFooter>
        <button type='button' className='btn btn-outline-secondary' onClick={close}>
          Cerrar
        </button>
        <button
          type='button'
          className='btn btn-primary'
          disabled={!detail || restoring}
          onClick={() => void restore()}
        >
          {restoring ? 'Restaurando...' : 'Restaurar esta versión'}
        </button>
      </ModalFooter>
    </Modal>
  );
};

export default RevisionsModal;
