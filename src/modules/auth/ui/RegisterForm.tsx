'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import {
  BUYER_ACTIVITY_OPTIONS,
  IPS_SECTOR_OPTIONS,
  LEGAL_NATURE_OPTIONS,
  type BuyerActivity,
  type IpsSector,
} from '@/shared/lib/buyerProfile';
import { isNitBase, nitCheckDigit, withCheckDigit } from '@/shared/lib/nit';
import type { SiteIconName } from '@/shared/lib/siteIcons';
import { STRONG_PASSWORD_HINT } from '@/shared/lib/validators';
import { CitySelect, DepartmentSelect, PasswordField, SiteIcon } from '@/shared/ui';

import { useRegisterMutation } from '../api/authApi';
import { authLabels } from '../lib/labels';
import {
  ESPEJO,
  INITIAL_FORM,
  REGISTER_STEPS,
  errorsOfStep,
  firstStepWithErrors,
  toRegisterRequest,
  validateRegister,
  type FormErrors,
  type RegisterForm as RegisterValues,
} from '../lib/registerForm';
import type { OrganizationType } from '../model/auth.types';
import { AuthField } from './AuthField';

/* Crear la cuenta, en tres pasos cortos: quien se registra, los datos de la
   organizacion y la cuenta de quien la administra. Son catorce campos: juntos
   llenaban la pantalla, y de lo que se elige en el primero depende que se pide
   en los otros dos. */

const ACCOUNT_TYPES: { value: OrganizationType; icon: SiteIconName; label: string; text: string }[] = [
  {
    value: 'BUYER',
    icon: 'hospital',
    label: 'Quiero comprar',
    text: 'Clínica, hospital, laboratorio, IPS o profesional de la salud.',
  },
  {
    value: 'SUPPLIER',
    icon: 'manufacturer',
    label: 'Quiero ser proveedor',
    text: 'Fabricante, importador o distribuidor.',
  },
];

interface RegisterFormProps {
  initialType?: OrganizationType;
  onLogin: () => void;
}

export const RegisterForm = ({ initialType = 'BUYER', onLogin }: RegisterFormProps) => {
  const [register, { isLoading }] = useRegisterMutation();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegisterValues>({ ...INITIAL_FORM, organizationType: initialType });
  const [errors, setErrors] = useState<FormErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [registered, setRegistered] = useState<{
    email: string;
    company: string;
    type: OrganizationType;
  } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const natural = form.legalNature === 'NATURAL_PERSON';
  const isBuyer = form.organizationType === 'BUYER';
  const isLast = step === REGISTER_STEPS.length - 1;

  /* En una persona natural, el titular del RUT y quien administra la cuenta
     casi siempre son la misma persona: su nombre y su correo se copian a la
     cuenta mientras quien se registra no los cambie alli. Si los cambia, es
     otra persona —una auxiliar de compras, por ejemplo— y deja de copiarse. */
  const [ownAccount, setOwnAccount] = useState({ name: false, email: false });

  /* Cambia varios campos a la vez y limpia sus errores: elegir otra naturaleza
     vacia la actividad, que depende de ella. */
  const patch = (values: Partial<RegisterValues>) => {
    setForm((current) => ({ ...current, ...values }));
    setErrors((current) => {
      const next = { ...current };
      (Object.keys(values) as (keyof RegisterValues)[]).forEach((key) => delete next[key]);
      return next;
    });
    setGeneralError(null);
  };

  const change =
    (field: keyof RegisterValues) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { value } = event.target;
      const mirror = ESPEJO[field];
      const copies = natural && mirror !== undefined && !ownAccount[mirror];
      patch({ [field]: value, ...(copies ? { [mirror]: value } : {}) });
      if (field === 'name' || field === 'email') {
        setOwnAccount((current) => ({ ...current, [field]: true }));
      }
    };

  /* Al cambiar de paso el foco va al titulo: sin eso se queda en un boton que ya
     no esta y un lector de pantalla no se entera del cambio. */
  const goTo = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  };

  const focusFirstError = () =>
    requestAnimationFrame(() =>
      heading.current
        ?.closest('form')
        ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"], .is-invalid')
        ?.focus(),
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setGeneralError(null);
    const found = validateRegister(form);
    const ofStep = errorsOfStep(found, step);
    if (Object.keys(ofStep).length > 0) {
      setErrors(ofStep);
      focusFirstError();
      return;
    }
    if (!isLast) return goTo(step + 1);

    const pending = firstStepWithErrors(found);
    if (pending >= 0) {
      setErrors(found);
      return goTo(pending);
    }

    try {
      await register(toRegisterRequest(form)).unwrap();
      setRegistered({
        email: form.email.trim(),
        company: form.organizationName.trim(),
        type: form.organizationType,
      });
    } catch (error) {
      const fieldErrors = extractFieldErrors(error) as FormErrors;
      setErrors(fieldErrors);
      const at = firstStepWithErrors(fieldErrors);
      if (at >= 0) goTo(at);
      /* Un campo que no esta en ningun paso no tiene donde pintarse. */
      if (at < 0) {
        setGeneralError(
          extractErrorMessage(error, 'No se pudo completar el registro. Intenta de nuevo.'),
        );
      }
    }
  };

  if (registered) {
    return (
      <div className='auth-form' role='status'>
        <span className='site-dialog-orb is-done'>
          <SiteIcon name='mail' />
        </span>
        <h2 id='auth-title'>Revisa tu correo</h2>
        <p>
          Registramos a <strong>{registered.company}</strong> y enviamos un enlace de verificación a{' '}
          <strong>{registered.email}</strong>. Ábrelo para activar tu cuenta. El enlace caduca en 2 horas.
        </p>
        <p>
          {registered.type === 'SUPPLIER'
            ? 'Tus productos quedarán publicados una vez Suminia complete la validación documental de tu empresa y de cada producto.'
            : 'Podrás generar órdenes de compra una vez Suminia complete la validación documental de tu organización.'}
        </p>
        <button type='button' className='site-btn is-block' onClick={onLogin}>
          {authLabels.login}
        </button>
      </div>
    );
  }

  const input = (
    id: string,
    field: keyof RegisterValues,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <input
      id={id}
      type='text'
      value={form[field]}
      aria-invalid={Boolean(errors[field])}
      onChange={change(field)}
      {...props}
    />
  );

  return (
    <form className='auth-form' onSubmit={submit} noValidate>
      <div className='auth-progress'>
        <span>
          Paso {step + 1} de {REGISTER_STEPS.length}
        </span>
        <i aria-hidden='true'>
          <b style={{ transform: `scaleX(${(step + 1) / REGISTER_STEPS.length})` }} />
        </i>
      </div>
      <h2 id='auth-title' ref={heading} tabIndex={-1}>
        {REGISTER_STEPS[step].title}
      </h2>

      {step === 0 && (
        <div className='auth-grid'>
          <fieldset className='auth-types is-wide'>
            <legend className='visually-hidden'>Tipo de cuenta</legend>
            {ACCOUNT_TYPES.map((type) => (
              <label key={type.value}>
                <input
                  type='radio'
                  name='reg-tipo'
                  checked={form.organizationType === type.value}
                  onChange={() =>
                    patch({
                      organizationType: type.value,
                      buyerActivity: '',
                      ipsSector: '',
                      activityOther: '',
                    })
                  }
                />
                <span>
                  <SiteIcon name={type.icon} />
                  <strong>{type.label}</strong>
                  <small>{type.text}</small>
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className='auth-options is-wide'>
            <legend>Naturaleza jurídica</legend>
            <div>
              {LEGAL_NATURE_OPTIONS.map((option) => (
                <label key={option.value}>
                  <input
                    type='radio'
                    name='reg-naturaleza'
                    checked={form.legalNature === option.value}
                    data-invalid={Boolean(errors.legalNature)}
                    onChange={() => {
                      patch({
                        legalNature: option.value,
                        buyerActivity: '',
                        ipsSector: '',
                        activityOther: '',
                      });
                      /* Los errores de la identificacion hablaban de la otra
                         naturaleza: "la razon social" para quien ahora da su
                         nombre. */
                      setErrors((current) => ({ ...current, taxId: undefined, legalName: undefined }));
                    }}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            {errors.legalNature ? (
              <p className='site-field-error' role='alert'>
                {errors.legalNature}
              </p>
            ) : (
              natural && (
                <p className='site-field-hint'>Se identifica con la cédula registrada en el RUT.</p>
              )
            )}
          </fieldset>

          {isBuyer && (
            <AuthField label='Actividad' htmlFor='reg-actividad' error={errors.buyerActivity} wide>
              <select
                id='reg-actividad'
                className='site-select'
                value={form.buyerActivity}
                aria-invalid={Boolean(errors.buyerActivity)}
                disabled={!form.legalNature}
                onChange={(event) =>
                  patch({
                    buyerActivity: event.target.value as BuyerActivity | '',
                    ipsSector: '',
                    activityOther: '',
                  })
                }
              >
                <option value=''>
                  {form.legalNature ? 'Selecciona' : 'Primero la naturaleza jurídica'}
                </option>
                {form.legalNature &&
                  BUYER_ACTIVITY_OPTIONS[form.legalNature].map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
              </select>
            </AuthField>
          )}
          {isBuyer && form.buyerActivity === 'IPS' && (
            <AuthField label='Sector de la IPS' htmlFor='reg-sector' error={errors.ipsSector} wide>
              <select
                id='reg-sector'
                className='site-select'
                value={form.ipsSector}
                aria-invalid={Boolean(errors.ipsSector)}
                onChange={(event) => patch({ ipsSector: event.target.value as IpsSector | '' })}
              >
                <option value=''>Selecciona</option>
                {IPS_SECTOR_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </AuthField>
          )}
          {isBuyer && form.buyerActivity === 'OTHER' && (
            <AuthField
              label='Actividad de la organización'
              htmlFor='reg-actividad-otra'
              error={errors.activityOther}
              wide
            >
              {input('reg-actividad-otra', 'activityOther')}
            </AuthField>
          )}
        </div>
      )}

      {step === 1 && (
        <div className='auth-grid'>
          {/* El NIT sin puntos y, al lado, su digito de verificacion: lo calcula
              la formula de la DIAN, de modo que no se escribe y no se equivoca. */}
          <AuthField
            label={natural ? 'Cédula, sin puntos' : 'NIT, sin puntos'}
            htmlFor='reg-nit'
            error={errors.taxId}
            hint={
              isNitBase(form.taxId)
                ? `${natural ? 'NIT del RUT' : 'NIT completo'}: ${withCheckDigit(form.taxId)}`
                : 'El dígito de verificación se calcula automáticamente.'
            }
          >
            <div className='auth-tax-id'>
              {input('reg-nit', 'taxId', {
                inputMode: 'numeric',
                maxLength: 10,
                onChange: (event) => patch({ taxId: event.target.value.replace(/\D/g, '') }),
              })}
              <output aria-label='Dígito de verificación'>
                {isNitBase(form.taxId) ? nitCheckDigit(form.taxId) : 'DV'}
              </output>
            </div>
          </AuthField>
          <AuthField
            label={natural ? 'Nombres y apellidos' : 'Razón social'}
            htmlFor='reg-razon'
            error={errors.legalName}
          >
            {input('reg-razon', 'legalName')}
          </AuthField>
          <AuthField label='Nombre comercial' htmlFor='reg-comercial' error={errors.organizationName}>
            {input('reg-comercial', 'organizationName')}
          </AuthField>
          <AuthField label='Correo de contacto' htmlFor='reg-correo-org' error={errors.organizationEmail}>
            {input('reg-correo-org', 'organizationEmail', { type: 'email' })}
          </AuthField>
          <AuthField label='Teléfono fijo o celular' htmlFor='reg-telefono' error={errors.organizationPhone}>
            {input('reg-telefono', 'organizationPhone', { type: 'tel' })}
          </AuthField>
          <AuthField label='Dirección' htmlFor='reg-direccion' error={errors.organizationAddress}>
            {input('reg-direccion', 'organizationAddress')}
          </AuthField>
          {/* De la lista del DANE: el departamento y la ciudad dentro de el. */}
          <AuthField label='Departamento' htmlFor='reg-departamento' error={errors.department}>
            <DepartmentSelect
              id='reg-departamento'
              className={`site-select${errors.department ? ' is-invalid' : ''}`}
              placeholder='Selecciona'
              value={form.department}
              onChange={(department) => patch({ department, city: '' })}
            />
          </AuthField>
          <AuthField label='Ciudad' htmlFor='reg-ciudad' error={errors.city}>
            <CitySelect
              id='reg-ciudad'
              className={`site-select${errors.city ? ' is-invalid' : ''}`}
              placeholder='Selecciona'
              department={form.department}
              value={form.city}
              onChange={(city) => patch({ city })}
            />
          </AuthField>
        </div>
      )}

      {isLast && (
        <div className='auth-grid'>
          <AuthField
            label='Nombre completo'
            htmlFor='reg-nombre'
            error={errors.name}
            hint='Persona que administrará la cuenta.'
          >
            {input('reg-nombre', 'name', { autoComplete: 'name' })}
          </AuthField>
          <AuthField
            label='Correo de acceso'
            htmlFor='reg-correo'
            error={errors.email}
            hint='Con este correo ingresarás a Suminia.'
          >
            {input('reg-correo', 'email', { type: 'email', autoComplete: 'username' })}
          </AuthField>
          <AuthField
            label='Contraseña'
            htmlFor='reg-contrasena'
            error={errors.password}
            hint={`${STRONG_PASSWORD_HINT}.`}
          >
            <PasswordField
              id='reg-contrasena'
              autoComplete='new-password'
              value={form.password}
              onChange={change('password')}
              invalid={Boolean(errors.password)}
            />
          </AuthField>
          <AuthField label='Confirmar contraseña' htmlFor='reg-confirmar' error={errors.confirmPassword}>
            <PasswordField
              id='reg-confirmar'
              autoComplete='new-password'
              value={form.confirmPassword}
              onChange={change('confirmPassword')}
              invalid={Boolean(errors.confirmPassword)}
            />
          </AuthField>
        </div>
      )}

      {generalError && (
        <p className='site-field-error' role='alert'>
          {generalError}
        </p>
      )}

      <div className='auth-actions'>
        {step > 0 && (
          <button type='button' className='site-btn is-secondary' onClick={() => goTo(step - 1)}>
            Atrás
          </button>
        )}
        <button type='submit' className='site-btn' disabled={isLoading}>
          {isLast ? (isLoading ? authLabels.registering : 'Crear cuenta') : 'Continuar'}
        </button>
      </div>
    </form>
  );
};

export default RegisterForm;
