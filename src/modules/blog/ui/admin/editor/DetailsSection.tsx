'use client';

import { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, X } from 'react-feather';

import { Panel } from '@/shared/ui';

import { BLOG_IMAGE_TYPES, useBlogImageUpload } from '../../../hooks/useBlogImageUpload';
import type { ArticleDraft } from '../../../hooks/useArticleDraft';
import { isProvisionalSlug, slugInput } from '../../../lib/slugify';

const MAX_TAGS = 12;

interface DetailsSectionProps {
  draft: ArticleDraft;
  categories: string[];
  authors: string[];
}

/* La firma institucional, para lo que no escribe una persona en concreto. */
const EDITORIAL_TEAM = 'Equipo editorial de Suminia';

/* Lo que acompaña al texto: portada, categoria, etiquetas, autor y URL. */
export const DetailsSection = ({ draft, categories, authors }: DetailsSectionProps) => {
  const { content, update, meta } = draft;
  const fileInput = useRef<HTMLInputElement>(null);
  const cover = useBlogImageUpload();
  const [tag, setTag] = useState('');
  const authorOptions = [
    ...new Set([EDITORIAL_TEAM, ...authors, ...(content.authorName ? [content.authorName] : [])]),
  ];

  const uploadCover = async (file: File) => {
    const image = await cover.upload(file);
    if (!image) return;
    /* Con el borrador de ese momento: si mientras subia se escribio el texto
       alternativo, se conserva. */
    update((current) => ({
      ...current,
      cover: { url: image.url, alt: current.cover?.alt ?? '' },
    }));
  };

  const addTag = () => {
    const value = tag.trim().replace(/\s+/g, ' ').slice(0, 40);
    setTag('');
    if (!value) return;
    update((current) =>
      current.tags.some((existing) => existing.toLowerCase() === value.toLowerCase()) ||
      current.tags.length >= MAX_TAGS
        ? current
        : { ...current, tags: [...current.tags, value] },
    );
  };

  const shownSlug = isProvisionalSlug(draft.slug) ? '' : draft.slug;

  return (
    <Panel title='Datos del artículo' description='Portada, clasificación y dirección web.'>
      <div className='form-grid'>
        <div className='form-grid-full'>
          <span className='form-label'>Portada</span>
          {content.cover?.url ? (
            <div className='blog-cover-field'>
              {/* eslint-disable-next-line @next/next/no-img-element --
                  imagen de S3 ya optimizada por el backend. */}
              <img src={content.cover.url} alt='' />
              <div className='blog-cover-field-body'>
                <label className='form-label' htmlFor='blog-cover-alt'>
                  Texto alternativo de la portada
                </label>
                <input
                  id='blog-cover-alt'
                  className='form-control'
                  maxLength={200}
                  value={content.cover.alt}
                  placeholder='Describe lo que muestra la imagen'
                  onChange={(event) => {
                    const alt = event.target.value;
                    update((current) =>
                      current.cover ? { ...current, cover: { ...current.cover, alt } } : current,
                    );
                  }}
                />
                <div className='blog-cover-field-actions'>
                  <button
                    type='button'
                    className='btn btn-outline-secondary btn-sm btn-with-icon'
                    onClick={() => fileInput.current?.click()}
                    disabled={cover.uploading}
                  >
                    <ImageIcon size={15} />
                    {cover.uploading ? 'Subiendo...' : 'Cambiar imagen'}
                  </button>
                  <button
                    type='button'
                    className='btn btn-outline-secondary btn-sm btn-with-icon'
                    onClick={() => update((current) => ({ ...current, cover: null }))}
                  >
                    <Trash2 size={15} />
                    Quitar
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type='button'
              className='blog-cover-empty'
              onClick={() => fileInput.current?.click()}
              disabled={cover.uploading}
            >
              <ImageIcon size={22} />
              <span>{cover.uploading ? 'Subiendo la imagen...' : 'Seleccionar la portada'}</span>
              <small className='font-light'>JPG, PNG o WebP. Se recomiendan 1600 × 900 px.</small>
            </button>
          )}
          <input
            ref={fileInput}
            type='file'
            accept={BLOG_IMAGE_TYPES}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void uploadCover(file);
            }}
          />
          {cover.error && <small className='text-danger d-block mt-1'>{cover.error}</small>}
        </div>

        <div>
          <label className='form-label' htmlFor='blog-category'>
            Categoría
          </label>
          <select
            id='blog-category'
            className='form-select form-control'
            value={content.category ?? ''}
            onChange={(event) => {
              const category = event.target.value || null;
              update((current) => ({ ...current, category }));
            }}
          >
            <option value=''>Sin categoría</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className='form-label' htmlFor='blog-author'>
            Autor
          </label>
          {/* Se elige, no se escribe: el autor es una de las cuentas que
              escriben en el blog, o la firma del equipo editorial. Si el
              articulo trae un nombre que ya no esta en la lista —una cuenta
              desactivada—, se conserva como opcion para no borrarlo al abrir. */}
          <select
            id='blog-author'
            className='form-select form-control'
            value={content.authorName}
            onChange={(event) => {
              const authorName = event.target.value;
              update((current) => ({ ...current, authorName }));
            }}
          >
            {!content.authorName && <option value=''>Sin autor</option>}
            {authorOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className='form-grid-full'>
          <label className='form-label' htmlFor='blog-tag'>
            Etiquetas
          </label>
          <div className='blog-tags-field'>
            {content.tags.map((value) => (
              <button
                type='button'
                key={value}
                className='filter-chip'
                onClick={() =>
                  update((current) => ({
                    ...current,
                    tags: current.tags.filter((existing) => existing !== value),
                  }))
                }
                aria-label={`Quitar la etiqueta ${value}`}
              >
                {value}
                <X size={13} />
              </button>
            ))}
            <input
              id='blog-tag'
              className='form-control'
              value={tag}
              placeholder={content.tags.length >= MAX_TAGS ? 'Máximo de etiquetas' : 'Escribe y pulsa Enter'}
              disabled={content.tags.length >= MAX_TAGS}
              onChange={(event) => setTag(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ',') {
                  event.preventDefault();
                  addTag();
                }
              }}
              onBlur={addTag}
            />
          </div>
        </div>

        <div className='form-grid-full'>
          <label className='form-label' htmlFor='blog-slug'>
            Dirección web
          </label>
          <div className='blog-slug-field'>
            <span className='font-light'>/blog/</span>
            <input
              id='blog-slug'
              className='form-control'
              maxLength={120}
              value={shownSlug}
              placeholder='se-genera-a-partir-del-titulo'
              onChange={(event) => draft.updateSlug(slugInput(event.target.value))}
            />
          </div>
          <small className='font-light'>
            {meta.everPublished
              ? 'El artículo ya se publicó: si cambias la dirección, la anterior redirige a la nueva.'
              : 'Sigue al título hasta la primera publicación. Sin tildes ni espacios.'}
          </small>
        </div>
      </div>
    </Panel>
  );
};

export default DetailsSection;
