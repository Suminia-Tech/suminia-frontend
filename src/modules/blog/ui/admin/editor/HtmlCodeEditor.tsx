'use client';

import { html } from '@codemirror/lang-html';
import type { EditorView } from '@codemirror/view';
import CodeMirror from '@uiw/react-codemirror';
import { useMemo } from 'react';

/* El campo de codigo del articulo: resaltado, autocierre de etiquetas y
   numeros de linea, que es lo que hace falta para encontrar el error de CSS
   que avisa la vista previa ("linea 12, columna 4").

   Se carga con next/dynamic y sin servidor desde el editor: CodeMirror mide el
   DOM al arrancar y en el servidor no hay DOM. */

interface HtmlCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Para insertar una imagen donde esta el cursor. */
  onReady?: (view: EditorView) => void;
}

export const HtmlCodeEditor = ({ value, onChange, onReady }: HtmlCodeEditorProps) => {
  const extensions = useMemo(() => [html({ autoCloseTags: true })], []);

  return (
    <CodeMirror
      className='blog-code-editor'
      value={value}
      height='560px'
      extensions={extensions}
      onChange={onChange}
      onCreateEditor={onReady}
      basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }}
      aria-label='Código HTML del artículo'
    />
  );
};

export default HtmlCodeEditor;
