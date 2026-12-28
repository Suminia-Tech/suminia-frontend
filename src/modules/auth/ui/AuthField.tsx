import type { ReactNode } from 'react';

/* Un campo de la ventana de acceso: la etiqueta siempre a la vista y, debajo, la
   ayuda o el error. */
export const AuthField = ({
  label,
  htmlFor,
  error,
  hint,
  wide,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: ReactNode;
  /** Ocupa las dos columnas. */
  wide?: boolean;
  children: ReactNode;
}) => (
  <div className={`site-field${wide ? ' is-wide' : ''}${error ? ' has-error' : ''}`}>
    <label htmlFor={htmlFor}>{label}</label>
    {children}
    {error ? (
      <p className='site-field-error' role='alert'>
        {error}
      </p>
    ) : (
      hint && <p className='site-field-hint'>{hint}</p>
    )}
  </div>
);

export default AuthField;
