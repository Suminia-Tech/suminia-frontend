'use client';

import { useRef, useState, type DragEvent, type ReactNode } from 'react';

/* Un hueco de documento que acepta el archivo arrastrado, ademas del boton de
   subir. Se suelta el archivo encima, se marca mientras pasa por encima
   (`is-dragover`) y se entrega por `onFile`, que es el mismo camino del
   boton: el formato y el tamaño los valida quien sube, no este componente.

   Desactivado —sin permiso o con otra subida en curso— no acepta nada, pero
   igual retiene el archivo: si no, el navegador lo abre en la pestaña y se
   pierde lo que se estaba llenando.

   Se lleva la cuenta de entradas porque `dragleave` salta tambien al pasar
   sobre cada hijo del hueco, y la marca parpadeaba. */
interface FileDropZoneProps {
  className: string;
  onFile: (file: File) => void;
  disabled?: boolean;
  /* El contenido, o una funcion que lo pinta sabiendo si hay un archivo
     encima: asi el hueco puede decir "suelta el archivo" en su texto. */
  children: ReactNode | ((dragging: boolean) => ReactNode);
}

const llevaArchivos = (event: DragEvent) => event.dataTransfer.types.includes('Files');

export const FileDropZone = ({ className, onFile, disabled = false, children }: FileDropZoneProps) => {
  const [dragging, setDragging] = useState(false);
  const entradas = useRef(0);

  const soltar = () => {
    entradas.current = 0;
    setDragging(false);
  };

  return (
    <div
      className={dragging ? `${className} is-dragover` : className}
      onDragEnter={(event) => {
        if (!llevaArchivos(event)) return;
        event.preventDefault();
        if (disabled) return;
        entradas.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (!llevaArchivos(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
      }}
      onDragLeave={(event) => {
        if (!llevaArchivos(event) || disabled) return;
        entradas.current -= 1;
        if (entradas.current <= 0) soltar();
      }}
      onDrop={(event) => {
        if (!llevaArchivos(event)) return;
        event.preventDefault();
        soltar();
        const file = event.dataTransfer.files[0];
        if (file && !disabled) onFile(file);
      }}
    >
      {typeof children === 'function' ? children(dragging) : children}
    </div>
  );
};

export default FileDropZone;
