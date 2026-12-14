'use client';

import { Panel } from '@/shared/ui';

import type { ArticleDraft } from '../../../hooks/useArticleDraft';
import { TEMPLATE_LABEL } from '../../../lib/articleLabels';
import type { BlogTemplate } from '../../../model/blog.types';

const TEMPLATES = Object.keys(TEMPLATE_LABEL) as BlogTemplate[];

/* Los colores de la marca, para no tener que buscar el codigo cada vez. */
const BRAND_ACCENTS = ['#077FAD', '#13A983', '#0B3C5D', '#E07A1F'];

/* Como se presenta el articulo: la plantilla y el color de acento, que tiñe
   la categoria, los enlaces y el indice. */
export const DesignSection = ({ draft }: { draft: ArticleDraft }) => {
  const { content, update } = draft;
  const { template, accent } = content.design;

  const setAccent = (value: string) =>
    update((current) => ({ ...current, design: { ...current.design, accent: value } }));

  return (
    <Panel title='Diseño' description='La plantilla y el color del artículo.'>
      <div className='blog-template-options' role='radiogroup' aria-label='Plantilla'>
        {TEMPLATES.map((key) => (
          <button
            type='button'
            key={key}
            role='radio'
            aria-checked={template === key}
            className={`blog-template-option${template === key ? ' is-selected' : ''}`}
            onClick={() =>
              update((current) => ({ ...current, design: { ...current.design, template: key } }))
            }
          >
            <span className={`blog-template-sketch sketch-${key}`} aria-hidden='true'>
              <i />
              <i />
              <i />
            </span>
            <strong>{TEMPLATE_LABEL[key].name}</strong>
            <small className='font-light'>{TEMPLATE_LABEL[key].description}</small>
          </button>
        ))}
      </div>

      <div className='blog-accent-field'>
        <label className='form-label' htmlFor='blog-accent'>
          Color de acento
        </label>
        <div className='blog-accent-row'>
          <input
            id='blog-accent'
            type='color'
            className='blog-accent-picker'
            value={accent}
            onChange={(event) => setAccent(event.target.value.toUpperCase())}
          />
          <span className='font-light'>{accent}</span>
          {BRAND_ACCENTS.map((color) => (
            <button
              type='button'
              key={color}
              className={`blog-accent-swatch${accent === color ? ' is-selected' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => setAccent(color)}
              aria-label={`Usar el color ${color}`}
            />
          ))}
        </div>
      </div>
    </Panel>
  );
};

export default DesignSection;
