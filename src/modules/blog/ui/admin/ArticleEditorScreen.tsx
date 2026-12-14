'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Clock, ExternalLink } from 'react-feather';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDateTime } from '@/shared/lib/dates';
import { ConfirmModal, PageSkeleton, PageTabs } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import {
  useCreatePreviewLinkMutation,
  useGetArticleQuery,
  useGetBlogMetaQuery,
  useUnpublishArticleMutation,
} from '../../api/blogApi';
import { useArticleDraft, type ArticleDraft, type SaveState } from '../../hooks/useArticleDraft';
import { ARTICLE_STATUS_LABEL, ARTICLE_STATUS_TONE } from '../../lib/articleLabels';
import type { ArticleDetail } from '../../model/blog.types';
import { ContentSection } from './editor/ContentSection';
import { DesignSection } from './editor/DesignSection';
import { DetailsSection } from './editor/DetailsSection';
import { LivePreview } from './editor/LivePreview';
import { PublishModal } from './editor/PublishModal';
import { RevisionsModal } from './editor/RevisionsModal';
import { SeoSection } from './editor/SeoSection';

/* El editor de un articulo: el formulario a la izquierda, por secciones, y la
   vista previa en vivo a la derecha.

   El borrador se guarda solo (ver useArticleDraft). Lo publicado no cambia
   hasta pulsar Publicar o Actualizar publicacion: se puede trabajar en un
   articulo en linea sin que la web vea las correcciones a medio hacer. */

type Section = 'content' | 'details' | 'design' | 'seo';

const SECTIONS: { key: Section; label: string }[] = [
  { key: 'content', label: 'Contenido' },
  { key: 'details', label: 'Datos' },
  { key: 'design', label: 'Diseño' },
  { key: 'seo', label: 'SEO' },
];

const SAVE_LABEL: Record<SaveState, string> = {
  saved: 'Borrador guardado',
  pending: 'Cambios sin guardar',
  saving: 'Guardando...',
  error: 'No se pudo guardar',
  conflict: 'Edición en conflicto',
};

const SaveIndicator = ({ draft }: { draft: ArticleDraft }) => (
  <span className={`blog-save-state is-${draft.state}`} role='status'>
    {SAVE_LABEL[draft.state]}
    {draft.state === 'saved' && draft.savedAt && (
      <small className='font-light'> · {formatDateTime(draft.savedAt.toISOString())}</small>
    )}
    {draft.state === 'error' && (
      <button type='button' className='btn btn-link btn-sm p-0 ms-2' onClick={() => void draft.flush()}>
        Reintentar
      </button>
    )}
  </span>
);

const Editor = ({ article, refetch }: { article: ArticleDetail; refetch: () => Promise<ArticleDetail | null> }) => {
  const draft = useArticleDraft(article);
  const { data: metaData } = useGetBlogMetaQuery();
  const [section, setSection] = useState<Section>('content');
  const [publishOpen, setPublishOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const [reloading, setReloading] = useState(false);

  const [createPreviewLink, { isLoading: creatingLink }] = useCreatePreviewLinkMutation();
  const [unpublish, { isLoading: unpublishing }] = useUnpublishArticleMutation();

  const { meta } = draft;
  const online = meta.status !== 'draft';

  /* Ctrl+S o Cmd+S guarda ya, en lugar de abrir el dialogo del navegador. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void draft.flush();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [draft]);

  /* El enlace firmado abre el borrador con el diseño de la web, sin sesion:
     sirve para mandarlo a revisar. La ventana se abre antes de pedirlo porque
     el navegador bloquea las que se abren despues de esperar una respuesta. */
  const openPreview = async () => {
    const tab = window.open('', '_blank');
    await draft.flush();
    try {
      const { data } = await createPreviewLink(article.id).unwrap();
      if (tab) tab.location.href = data.url;
      else window.location.href = data.url;
    } catch (failure) {
      tab?.close();
      toast.error(extractErrorMessage(failure, 'No fue posible crear el enlace de vista previa.'));
    }
  };

  const confirmUnpublish = async () => {
    try {
      const { data } = await unpublish(article.id).unwrap();
      draft.applyServer(data);
      setUnpublishOpen(false);
      toast.success('El artículo dejó de estar publicado.');
    } catch (failure) {
      toast.error(extractErrorMessage(failure, 'No fue posible despublicar el artículo.'));
    }
  };

  const loadSaved = async () => {
    setReloading(true);
    const latest = await refetch();
    setReloading(false);
    if (latest) draft.reset(latest);
  };

  return (
    <div className='blog-editor'>
      <header className='blog-editor-bar'>
        <Link href='/admin/blog' className='btn btn-outline-secondary btn-sm btn-with-icon'>
          <ArrowLeft size={15} />
          Artículos
        </Link>

        <div className='blog-editor-bar-title'>
          <strong>{draft.content.title || 'Sin título'}</strong>
          <span className='blog-editor-bar-meta'>
            <span className={`status-pill status-${ARTICLE_STATUS_TONE[meta.status]}`}>
              {ARTICLE_STATUS_LABEL[meta.status]}
              {meta.status === 'scheduled' && meta.publishAt && ` · ${formatDateTime(meta.publishAt)}`}
            </span>
            {online && meta.hasUnpublishedChanges && (
              <span className='font-light'>El borrador tiene cambios sin publicar</span>
            )}
            <SaveIndicator draft={draft} />
          </span>
        </div>

        <div className='blog-editor-bar-actions'>
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => setRevisionsOpen(true)}
          >
            <Clock size={15} />
            Versiones
          </button>
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => void openPreview()}
            disabled={creatingLink}
          >
            <ExternalLink size={15} />
            Vista previa
          </button>
          {online && (
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm'
              onClick={() => setUnpublishOpen(true)}
            >
              Despublicar
            </button>
          )}
          <button
            type='button'
            className='btn btn-primary btn-sm'
            onClick={() => setPublishOpen(true)}
            disabled={draft.state === 'conflict'}
          >
            {online ? 'Actualizar publicación' : 'Publicar'}
          </button>
        </div>
      </header>

      {draft.state === 'error' && draft.error && (
        <div className='alert alert-danger d-flex gap-2 align-items-center'>
          <AlertCircle size={18} />
          <span>{draft.error} Tus cambios siguen en esta pantalla.</span>
        </div>
      )}

      <PageTabs
        tabs={SECTIONS}
        active={section}
        onSelect={(key) => setSection(key as Section)}
        label='Secciones del artículo'
      />

      <div className='blog-editor-grid'>
        <div className='blog-editor-form'>
          {section === 'content' && <ContentSection draft={draft} />}
          {section === 'details' && (
            <DetailsSection
              draft={draft}
              categories={metaData?.data.categories ?? []}
              authors={metaData?.data.authors ?? []}
            />
          )}
          {section === 'design' && <DesignSection draft={draft} />}
          {section === 'seo' && <SeoSection draft={draft} />}
        </div>
        <LivePreview content={draft.content} publishedAt={meta.publishAt} />
      </div>

      <PublishModal
        isOpen={publishOpen}
        onClose={() => setPublishOpen(false)}
        draft={draft}
        articleId={article.id}
      />

      <RevisionsModal
        isOpen={revisionsOpen}
        onClose={() => setRevisionsOpen(false)}
        articleId={article.id}
        onRestore={draft.restore}
      />

      <ConfirmModal
        isOpen={unpublishOpen}
        onClose={() => setUnpublishOpen(false)}
        onConfirm={() => void confirmUnpublish()}
        title='Despublicar el artículo'
        confirmLabel='Despublicar'
        loadingLabel='Despublicando...'
        isLoading={unpublishing}
      >
        El artículo deja de verse en la web y su dirección responde como no encontrada. El
        borrador se conserva y puedes volver a publicarlo.
      </ConfirmModal>

      {/* Otra persona guardo mientras se editaba. Nada se guarda hasta que se
          decida: perder lo propio o pisar lo ajeno no puede pasar solo. */}
      <Modal className='delete-account-modal' centered isOpen={draft.state === 'conflict'} backdrop='static'>
        <ModalHeader></ModalHeader>
        <ModalBody className='text-center pb-2'>
          <h4 className='mb-2'>El artículo cambió mientras lo editabas</h4>
          <div className='font-light'>
            {draft.error} Puedes conservar tus cambios, que reemplazan los de la otra persona,
            o cargar la versión guardada y descartar los tuyos.
          </div>
        </ModalBody>
        <ModalFooter className='d-block text-center pt-0 pb-4 border-0'>
          <button
            type='button'
            className='btn btn-outline-secondary me-2'
            onClick={() => void loadSaved()}
            disabled={reloading}
          >
            {reloading ? 'Cargando...' : 'Cargar la versión guardada'}
          </button>
          <button type='button' className='btn btn-primary' onClick={() => void draft.keepMine()}>
            Conservar mis cambios
          </button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export const ArticleEditorScreen = ({ articleId }: { articleId: string }) => {
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const { data, isLoading, isError, error, refetch } = useGetArticleQuery(articleId, {
    skip: !hydrated,
    refetchOnMountOrArgChange: true,
  });

  if (!hydrated || isLoading) return <PageSkeleton variant='list' />;

  if (isError || !data) {
    return (
      <div className='catalog-empty'>
        <AlertCircle size={30} />
        <h5>No fue posible abrir el artículo</h5>
        <p className='font-light'>{extractErrorMessage(error, 'Vuelve a intentarlo en un momento.')}</p>
        <Link href='/admin/blog' className='btn btn-outline-secondary btn-sm'>
          Volver a los artículos
        </Link>
      </div>
    );
  }

  return (
    <Editor
      key={data.data.id}
      article={data.data}
      refetch={async () => {
        const result = await refetch();
        return result.data?.data ?? null;
      }}
    />
  );
};

export default ArticleEditorScreen;
