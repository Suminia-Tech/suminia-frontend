import { Check } from 'react-feather';

/* La franja de pasos de un proceso largo dentro de un modal: numero y nombre
   de cada paso, unidos por una linea. Dice donde se esta y cuanto falta.

   Los pasos hasta `reached` se pueden abrir si hay `onSelect`; los siguientes
   no, porque a ellos se llega continuando, que es lo que valida el paso
   abierto. Sin `onSelect` la franja solo informa: la importacion avanza
   segun lo que pasa con el archivo, no a voluntad. */
interface FormStepsProps {
  steps: { id: string; label: string }[];
  current: number;
  reached?: number;
  onSelect?: (index: number) => void;
}

export const FormSteps = ({ steps, current, reached = current, onSelect }: FormStepsProps) => (
  <ol className='form-steps'>
    {steps.map((item, index) => {
      const state = index === current ? 'is-current' : index < current ? 'is-done' : '';

      return (
        <li key={item.id}>
          <button
            type='button'
            className={`form-step ${state}`}
            disabled={!onSelect || index > reached || index === current}
            aria-current={index === current ? 'step' : undefined}
            onClick={() => onSelect?.(index)}
          >
            <span className='form-step-number'>
              {index < current ? <Check size={14} /> : index + 1}
            </span>
            <span className='form-step-label'>{item.label}</span>
          </button>
        </li>
      );
    })}
  </ol>
);

export default FormSteps;
