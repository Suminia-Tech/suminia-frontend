'use client';

import { useEffect, useState } from 'react';

import { ArticleView, type ArticleViewData } from './ArticleView';

/* Lo que se pinta dentro del iframe del editor: el articulo con los estilos
   reales de la web, alimentado por mensajes del editor.

   Es una pagina de la propia web y no un srcDoc: asi carga el CSS del sitio y
   la vista previa es la pagina publicada, no una imitacion.

   Solo acepta mensajes de la ventana que la contiene y del mismo origen. Sin
   esa comprobacion, cualquier sitio que la abriera en un iframe podria
   pintar dentro lo que quisiera con la direccion de Suminia. Lo que llega ya
   paso por la limpieza del backend. */

export const PREVIEW_MESSAGE = 'suminia-blog-preview';
export const PREVIEW_READY = 'suminia-blog-preview-ready';

export interface PreviewMessage {
  type: typeof PREVIEW_MESSAGE;
  article: ArticleViewData;
}

const isPreviewMessage = (data: unknown): data is PreviewMessage =>
  typeof data === 'object' &&
  data !== null &&
  (data as { type?: unknown }).type === PREVIEW_MESSAGE &&
  typeof (data as { article?: unknown }).article === 'object';

export const LivePreviewScreen = () => {
  const [article, setArticle] = useState<ArticleViewData | null>(null);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== window.parent) return;
      if (isPreviewMessage(event.data)) setArticle(event.data.article);
    };
    window.addEventListener('message', receive);
    /* Avisa que ya escucha: el editor manda entonces lo ultimo que tenga. */
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener('message', receive);
  }, []);

  if (!article) {
    return <p className='blog-preview-waiting font-light'>Cargando la vista previa...</p>;
  }

  return <ArticleView article={article} />;
};

export default LivePreviewScreen;
