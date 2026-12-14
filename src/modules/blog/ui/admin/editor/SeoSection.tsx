'use client';

import { useMemo } from 'react';
import { CheckCircle, XCircle } from 'react-feather';

import { Panel } from '@/shared/ui';

import type { ArticleDraft } from '../../../hooks/useArticleDraft';
import { scoreArticle, scoreTone } from '../../../lib/seoScore';
import type { ArticleSeo } from '../../../model/blog.types';

/* Como aparece el articulo en Google y al compartirlo, con el puntaje que
   dice que falta. Los campos vacios toman el titulo y el resumen. */
export const SeoSection = ({ draft }: { draft: ArticleDraft }) => {
  const { content, update } = draft;
  const { seo } = content;
  const result = useMemo(() => scoreArticle(content, draft.slug), [content, draft.slug]);

  const set = <K extends keyof ArticleSeo>(key: K, value: ArticleSeo[K]) =>
    update((current) => ({ ...current, seo: { ...current.seo, [key]: value } }));

  const shownTitle = seo.title || content.title;
  const shownDescription = seo.description || content.excerpt;

  return (
    <>
      <Panel
        title='Puntaje SEO'
        description='Orientativo: no impide publicar.'
        aside={
          <span className={`blog-seo-score status-pill status-${scoreTone(result.score)}`}>
            {result.score} / 100
          </span>
        }
      >
        <ul className='blog-seo-checks'>
          {result.checks.map((check) => (
            <li key={check.key} className={check.ok ? 'is-ok' : 'is-missing'}>
              {check.ok ? <CheckCircle size={16} /> : <XCircle size={16} />}
              <span>
                {check.label}
                {!check.ok && <small className='font-light d-block'>{check.hint}</small>}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title='Resultado en buscadores'>
        {/* Como se vera en Google, para medir a ojo si el titulo se corta. */}
        <div className='blog-serp-preview' aria-hidden='true'>
          <span className='blog-serp-url'>suminia.io › blog › {draft.slug}</span>
          <span className='blog-serp-title'>{shownTitle || 'Título del artículo'}</span>
          <span className='blog-serp-description'>
            {shownDescription || 'La descripción del artículo aparece aquí.'}
          </span>
        </div>

        <div className='form-grid'>
          <div className='form-grid-full'>
            <label className='form-label' htmlFor='blog-seo-keyword'>
              Palabra clave principal
            </label>
            <input
              id='blog-seo-keyword'
              className='form-control'
              maxLength={80}
              value={seo.focusKeyword}
              placeholder='Por ejemplo: compras hospitalarias'
              onChange={(event) => set('focusKeyword', event.target.value)}
            />
          </div>

          <div className='form-grid-full'>
            <label className='form-label' htmlFor='blog-seo-title'>
              Título para buscadores
            </label>
            <input
              id='blog-seo-title'
              className='form-control'
              maxLength={90}
              value={seo.title}
              placeholder={content.title}
              onChange={(event) => set('title', event.target.value)}
            />
            <small className='font-light'>
              {shownTitle.length} caracteres. Vacío, se usa el título del artículo.
            </small>
          </div>

          <div className='form-grid-full'>
            <label className='form-label' htmlFor='blog-seo-description'>
              Descripción
            </label>
            <textarea
              id='blog-seo-description'
              className='form-control'
              rows={3}
              maxLength={200}
              value={seo.description}
              placeholder={content.excerpt}
              onChange={(event) => set('description', event.target.value)}
            />
            <small className='font-light'>
              {shownDescription.length} caracteres. Vacía, se usa el resumen.
            </small>
          </div>

          <div>
            <label className='form-label' htmlFor='blog-seo-og'>
              Imagen al compartir
            </label>
            <input
              id='blog-seo-og'
              className='form-control'
              type='url'
              value={seo.ogImage}
              placeholder='Vacía, se usa la portada'
              onChange={(event) => set('ogImage', event.target.value)}
            />
          </div>

          <div>
            <label className='form-label' htmlFor='blog-seo-canonical'>
              URL canónica
            </label>
            <input
              id='blog-seo-canonical'
              className='form-control'
              type='url'
              value={seo.canonical}
              placeholder='Solo si el artículo se publicó primero en otro sitio'
              onChange={(event) => set('canonical', event.target.value)}
            />
          </div>

          <div className='form-grid-full'>
            <label className='blog-check'>
              <input
                type='checkbox'
                className='form-check-input'
                checked={seo.noindex}
                onChange={(event) => set('noindex', event.target.checked)}
              />
              <span>
                No mostrar en buscadores
                <small className='font-light d-block'>
                  El artículo se publica, pero Google no lo indexa y no entra al mapa del sitio.
                </small>
              </span>
            </label>
          </div>
        </div>
      </Panel>
    </>
  );
};

export default SeoSection;
