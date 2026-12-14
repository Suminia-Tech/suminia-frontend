'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Monitor, Smartphone } from 'react-feather';

import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

import { useRenderHtmlMutation } from '../../../api/blogApi';
import type { ArticleContent, RenderedPreview } from '../../../model/blog.types';
import type { ArticleViewData } from '../../public/ArticleView';
import { PREVIEW_MESSAGE, PREVIEW_READY } from '../../public/LivePreviewScreen';

/* La vista previa en vivo: el articulo como saldra en la web, al lado del
   codigo.

   El HTML se manda al backend para limpiarlo —la misma limpieza que al
   publicar— y lo que vuelve se le pasa al iframe por mensaje. Asi lo que se
   ve es lo que se publica: si la limpieza quita algo, desaparece tambien
   aqui, y un error de CSS se ve antes de publicar.

   El resto del articulo —titulo, portada, plantilla— no necesita al backend y
   se actualiza al instante. */

const PREVIEW_PATH = '/blog/live-preview';

const READING_WPM = 220;

interface LivePreviewProps {
  content: ArticleContent;
  publishedAt: string | null;
}

export const LivePreview = ({ content, publishedAt }: LivePreviewProps) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState<'desktop' | 'mobile'>('desktop');
  const [rendered, setRendered] = useState<RenderedPreview | null>(null);
  const [ready, setReady] = useState(false);
  const [render] = useRenderHtmlMutation();

  const html = useDebouncedValue(content.html, 600);

  /* El HTML limpio. Si llega una respuesta vieja despues de una nueva, se
     descarta: la que vale es la del ultimo HTML pedido. */
  const lastRequested = useRef('');
  useEffect(() => {
    lastRequested.current = html;
    render(html)
      .unwrap()
      .then(({ data }) => {
        if (lastRequested.current === html) setRendered(data);
      })
      .catch(() => undefined);
  }, [html, render]);

  /* El iframe avisa cuando ya escucha. Se acepta el aviso solo de el mismo. */
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frame.current?.contentWindow) return;
      if ((event.data as { type?: string })?.type === PREVIEW_READY) setReady(true);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  useEffect(() => {
    if (!ready || !rendered || !frame.current?.contentWindow) return;
    const article: ArticleViewData = {
      title: content.title,
      excerpt: content.excerpt,
      cover: content.cover,
      category: content.category,
      tags: content.tags,
      authorName: content.authorName,
      design: content.design,
      html: rendered.html,
      fonts: rendered.fonts,
      toc: rendered.toc,
      readingMinutes: Math.max(1, Math.round(rendered.words / READING_WPM)),
      publishedAt: publishedAt ?? new Date().toISOString(),
    };
    frame.current.contentWindow.postMessage(
      { type: PREVIEW_MESSAGE, article },
      window.location.origin,
    );
  }, [ready, rendered, content, publishedAt]);

  return (
    <section className='blog-live-preview'>
      <header className='blog-live-preview-bar'>
        <span className='font-light'>Vista previa</span>
        <div className='blog-live-preview-widths' role='group' aria-label='Ancho de la vista previa'>
          <button
            type='button'
            className={width === 'desktop' ? 'active' : undefined}
            aria-pressed={width === 'desktop'}
            onClick={() => setWidth('desktop')}
            title='Computador'
          >
            <Monitor size={15} />
          </button>
          <button
            type='button'
            className={width === 'mobile' ? 'active' : undefined}
            aria-pressed={width === 'mobile'}
            onClick={() => setWidth('mobile')}
            title='Teléfono'
          >
            <Smartphone size={15} />
          </button>
        </div>
      </header>

      {rendered?.error && (
        <div className='alert alert-danger blog-live-preview-error'>
          <AlertCircle size={16} />
          <span>{rendered.error}</span>
        </div>
      )}

      <div className={`blog-live-preview-frame is-${width}`}>
        <iframe ref={frame} src={PREVIEW_PATH} title='Vista previa del artículo' />
      </div>
    </section>
  );
};

export default LivePreview;
