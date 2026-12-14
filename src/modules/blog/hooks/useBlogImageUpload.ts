'use client';

import { useState } from 'react';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatMegabytes, uploadToStorage } from '@/shared/lib/storageUpload';

import { useProcessBlogImageMutation, useRequestBlogImageUploadMutation } from '../api/blogApi';
import type { BlogImage } from '../model/blog.types';

/* Subir una imagen del blog: el navegador la manda directo al almacenamiento
   con un permiso firmado y el backend la convierte a WebP en dos tamaños.

   Devuelve la imagen o null; el error queda en `error` para mostrarlo junto
   al control que la pidio. */

export const BLOG_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif';

export const useBlogImageUpload = () => {
  const [requestUpload] = useRequestBlogImageUploadMutation();
  const [processImage] = useProcessBlogImageMutation();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File): Promise<BlogImage | null> => {
    setUploading(true);
    setError(null);
    try {
      const { data: ticket } = await requestUpload(file.type).unwrap();
      if (file.size > ticket.maxBytes) {
        throw new Error(`La imagen supera el máximo de ${formatMegabytes(ticket.maxBytes)}.`);
      }
      await uploadToStorage(ticket, file, 'la imagen');
      const { data } = await processImage(ticket.storageKey).unwrap();
      return data;
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : extractErrorMessage(failure, 'No se pudo subir la imagen.'),
      );
      return null;
    } finally {
      setUploading(false);
    }
  };

  return { upload, uploading, error, clearError: () => setError(null) };
};

/* La etiqueta que se inserta en el HTML: el tamaño grande y el de 800 px, para
   que un telefono no descargue la imagen de escritorio. Ancho y alto evitan
   que el texto salte cuando la imagen termina de cargar. */
export const imageTag = (image: BlogImage, alt: string): string =>
  `<figure>\n  <img src="${image.url}" srcset="${image.url800} 800w, ${image.url} ${image.width}w" ` +
  `sizes="(max-width: 800px) 100vw, 800px" width="${image.width}" height="${image.height}" ` +
  `alt="${alt.replace(/"/g, '&quot;')}" loading="lazy" decoding="async">\n</figure>\n`;
