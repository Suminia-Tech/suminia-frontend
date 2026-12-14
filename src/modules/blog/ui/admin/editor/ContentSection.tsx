'use client';

import type { EditorView } from '@codemirror/view';
import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { Image as ImageIcon } from 'react-feather';

import { Panel } from '@/shared/ui';

import { BLOG_IMAGE_TYPES, imageTag, useBlogImageUpload } from '../../../hooks/useBlogImageUpload';
import type { ArticleDraft } from '../../../hooks/useArticleDraft';

const HtmlCodeEditor = dynamic(() => import('./HtmlCodeEditor'), {
  ssr: false,
  loading: () => <div className='blog-code-editor is-loading' />,
});

const EXCERPT_MAX = 300;

/* Lo que se lee: titulo, resumen y el cuerpo en HTML. */
export const ContentSection = ({ draft }: { draft: ArticleDraft }) => {
  const { content, update } = draft;
  const view = useRef<EditorView | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const image = useBlogImageUpload();

  /* La imagen va donde estaba el cursor al elegirla. Se inserta con una
     transaccion del editor y no reescribiendo el HTML: si mientras subia se
     siguio escribiendo, nada de eso se pierde. */
  const insertImage = async (file: File) => {
    const uploaded = await image.upload(file);
    if (!uploaded) return;
    const tag = imageTag(uploaded, '');
    const editor = view.current;
    if (editor) {
      editor.dispatch(editor.state.replaceSelection(tag));
      editor.focus();
    } else {
      update((current) => ({ ...current, html: `${current.html}\n${tag}` }));
    }
  };

  return (
    <Panel title='Contenido' description='Lo que se lee en el artículo.'>
      <div className='form-grid'>
        <div className='form-grid-full'>
          <label className='form-label' htmlFor='blog-title'>
            Título
          </label>
          <input
            id='blog-title'
            className='form-control'
            value={content.title}
            maxLength={160}
            onChange={(event) => {
              const title = event.target.value;
              update((current) => ({ ...current, title }));
            }}
          />
        </div>

        <div className='form-grid-full'>
          <label className='form-label' htmlFor='blog-excerpt'>
            Resumen
          </label>
          <textarea
            id='blog-excerpt'
            className='form-control'
            rows={3}
            maxLength={EXCERPT_MAX}
            value={content.excerpt}
            onChange={(event) => {
              const excerpt = event.target.value;
              update((current) => ({ ...current, excerpt }));
            }}
          />
          <small className='font-light'>
            Aparece en la lista del blog y debajo del título. {content.excerpt.length} de{' '}
            {EXCERPT_MAX} caracteres.
          </small>
        </div>

        <div className='form-grid-full'>
          <div className='blog-code-head'>
            <span className='form-label mb-0'>Cuerpo del artículo (HTML)</span>
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm btn-with-icon'
              onClick={() => fileInput.current?.click()}
              disabled={image.uploading}
            >
              <ImageIcon size={15} />
              {image.uploading ? 'Subiendo imagen...' : 'Insertar imagen'}
            </button>
            <input
              ref={fileInput}
              type='file'
              accept={BLOG_IMAGE_TYPES}
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void insertImage(file);
              }}
            />
          </div>
          {image.error && <small className='text-danger d-block mb-2'>{image.error}</small>}

          <HtmlCodeEditor
            value={content.html}
            onChange={(html) => update((current) => ({ ...current, html }))}
            onReady={(editor) => {
              view.current = editor;
            }}
          />
          <small className='font-light'>
            Admite estilos propios en una etiqueta &lt;style&gt;: solo afectan a este
            artículo. Los scripts y los formularios se eliminan al publicar. Escribe el texto
            alternativo de cada imagen en su atributo alt.
          </small>
        </div>
      </div>
    </Panel>
  );
};

export default ContentSection;
