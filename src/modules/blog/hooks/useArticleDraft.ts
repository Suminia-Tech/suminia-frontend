'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveArticleMutation } from '../api/blogApi';
import { slugify } from '../lib/slugify';
import type { ArticleContent, ArticleDetail } from '../model/blog.types';

/* El borrador que se edita, con su guardado automatico.

   Tres reglas, y cada una corrige algo que sale mal si no esta:

   1. La copia local es la verdad mientras se escribe. La respuesta del
      guardado trae lo que se envio hace un instante; si se copiara encima, se
      perderia lo escrito mientras viajaba. De la respuesta solo se toma lo
      que decide el servidor: la version, la URL definitiva y el estado.

   2. Una escritura a la vez, en cola. Dos guardados en vuelo llegarian con la
      misma version y el segundo responderia 409 contra uno mismo. Cada
      guardado espera al anterior y, al tocarle, mira si todavia hay algo
      nuevo: los que sobran no envian nada.

   3. Si otra persona guardo en medio, el servidor responde 409 y el guardado
      automatico se detiene hasta que alguien decida: quedarse con lo suyo
      (sobrescribir) o cargar lo que guardo la otra persona. */

const AUTOSAVE_DELAY = 1500;

export type SaveState = 'saved' | 'pending' | 'saving' | 'error' | 'conflict';

/* Lo del articulo que decide el servidor, sin el borrador. */
export type ArticleMeta = Omit<ArticleDetail, 'draft'>;

const metaOf = ({ draft: _draft, ...meta }: ArticleDetail): ArticleMeta => meta;

const errorStatus = (error: unknown): number | undefined =>
  typeof error === 'object' && error !== null && 'status' in error
    ? (error as { status?: number }).status
    : undefined;

interface FlushOptions {
  /** Guardar aunque la version no coincida: la persona ya vio el aviso. */
  overwrite?: boolean;
  /** Guardar una version de lo anterior antes de escribir encima. */
  forceRevision?: boolean;
}

export const useArticleDraft = (article: ArticleDetail) => {
  const [save] = useSaveArticleMutation();

  const [content, setContent] = useState<ArticleContent>(article.draft);
  /* La URL escrita a mano. Null mientras sigue al titulo, que es solo hasta
     la primera publicacion: despues una URL que cambia rompe los enlaces. */
  const [manualSlug, setManualSlug] = useState<string | null>(null);
  const [meta, setMeta] = useState<ArticleMeta>(() => metaOf(article));
  const [state, setState] = useState<SaveState>('saved');
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const version = useRef(article.version);
  /* Contadores de cambios: cuantos lleva la persona y hasta cual esta
     guardado. Mas fiable que comparar el contenido, y no cuesta nada. */
  const edits = useRef(0);
  const savedEdits = useRef(0);
  const conflict = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  /* Lo que se envia sale de aqui y no del estado: se actualiza en el mismo
     instante del cambio, mientras que el estado espera al siguiente pintado.
     Restaurar una version cambia el borrador y guarda enseguida, y leyendo el
     estado habria enviado el borrador de antes. */
  const contentRef = useRef(content);
  const slugRef = useRef(manualSlug);
  const everPublished = useRef(article.everPublished);

  /* Lo que decide el servidor, en el estado y en la referencia a la vez. */
  const applyMeta = (detail: ArticleDetail) => {
    version.current = detail.version;
    everPublished.current = detail.everPublished;
    setMeta(metaOf(detail));
  };

  const wantedSlug = (): string | undefined => {
    if (slugRef.current !== null) return slugRef.current;
    const title = contentRef.current.title.trim();
    if (!everPublished.current && title) return slugify(title);
    return undefined;
  };

  const markEdited = () => {
    edits.current += 1;
    if (!conflict.current) setState('pending');
  };

  /** Cambia el borrador a partir del actual. Siempre con funcion: una subida
      de imagen que termina tarde no puede devolver el borrador a como estaba
      cuando empezo. */
  const update = useCallback((recipe: (current: ArticleContent) => ArticleContent) => {
    contentRef.current = recipe(contentRef.current);
    setContent(contentRef.current);
    markEdited();
  }, []);

  const updateSlug = useCallback((value: string) => {
    slugRef.current = value;
    setManualSlug(value);
    markEdited();
  }, []);

  const runSave = async (options: FlushOptions): Promise<boolean> => {
    if (conflict.current && !options.overwrite) return false;
    const target = edits.current;
    if (target === savedEdits.current && !options.overwrite && !options.forceRevision) {
      return true;
    }

    setState('saving');
    setError(null);
    try {
      const { data } = await save({
        id: article.id,
        content: contentRef.current,
        slug: wantedSlug(),
        version: version.current,
        overwrite: options.overwrite,
        forceRevision: options.forceRevision,
      }).unwrap();

      applyMeta(data);
      conflict.current = false;
      savedEdits.current = target;
      setSavedAt(new Date());
      setState(edits.current > target ? 'pending' : 'saved');
      return true;
    } catch (failure) {
      if (errorStatus(failure) === 409) {
        conflict.current = true;
        setState('conflict');
        setError(
          extractErrorMessage(failure, 'Otra persona cambió este artículo mientras lo editabas.'),
        );
      } else {
        setState('error');
        setError(extractErrorMessage(failure, 'No se pudo guardar el borrador.'));
      }
      return false;
    }
  };

  /** Guarda ya, detras de lo que este en curso. */
  const flush = useCallback((options: FlushOptions = {}): Promise<boolean> => {
    const next = queue.current.then(() => runSave(options));
    queue.current = next.catch(() => undefined);
    return next;
    // runSave lee todo de refs; no depende del render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* El guardado automatico: un momento despues del ultimo cambio. */
  useEffect(() => {
    if (state !== 'pending') return;
    const timer = window.setTimeout(() => void flush(), AUTOSAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [content, manualSlug, state, flush]);

  /* Salir con cambios sin guardar: el navegador pregunta. */
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (edits.current === savedEdits.current) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  /** Lo que respondio publicar o despublicar: cambia la version y el estado,
      no el borrador. */
  const applyServer = useCallback((detail: ArticleDetail) => applyMeta(detail), []);

  /** Descarta lo local y carga lo guardado: resolver un conflicto a favor de
      la otra persona. */
  const reset = useCallback((detail: ArticleDetail) => {
    applyMeta(detail);
    conflict.current = false;
    edits.current = 0;
    savedEdits.current = 0;
    contentRef.current = detail.draft;
    slugRef.current = null;
    setContent(detail.draft);
    setManualSlug(null);
    setError(null);
    setState('saved');
  }, []);

  /** Quedarse con lo propio aunque otra persona haya guardado. */
  const keepMine = useCallback(() => flush({ overwrite: true }), [flush]);

  /** Vuelve a una version anterior. Lo que habia queda guardado como version,
      de modo que restaurar nunca pierde nada. */
  const restore = useCallback(
    (snapshot: ArticleContent) => {
      update(() => snapshot);
      return flush({ forceRevision: true });
    },
    [update, flush],
  );

  return {
    content,
    meta,
    state,
    error,
    savedAt,
    /* La URL que se ve: la escrita a mano, o la que decidio el servidor —que
       le agrega un sufijo si ya estaba tomada—, o mientras se escribe el
       titulo, la que va a salir de el. */
    slug:
      manualSlug ??
      (meta.everPublished || state === 'saved'
        ? meta.slug
        : slugify(content.title) || meta.slug),
    update,
    updateSlug,
    flush,
    applyServer,
    reset,
    keepMine,
    restore,
  };
};

export type ArticleDraft = ReturnType<typeof useArticleDraft>;
