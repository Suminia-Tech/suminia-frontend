'use client';

import {
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { Col, Input, Row } from 'reactstrap';

import { LOGINMODAL } from '@/_template/ReduxToolkit/Reducers/ModalReducer';
import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import {
  BUYER_ACTIVITY_OPTIONS,
  IPS_SECTOR_OPTIONS,
  LEGAL_NATURE_OPTIONS,
  type BuyerActivity,
  type IpsSector,
  type LegalNature,
} from '@/shared/lib/buyerProfile';
import { isNitBase, nitCheckDigit, withCheckDigit } from '@/shared/lib/nit';
import { STRONG_PASSWORD_HINT, isEmail } from '@/shared/lib/validators';
import { CitySelect, DepartmentSelect, PasswordField, SubmitButton } from '@/shared/ui';
import { useAppDispatch } from '@/store/hooks';

import { useRegisterMutation } from '../api/authApi';
import { authLabels } from '../lib/labels';
import { validatePasswordFields } from '../lib/passwordForm';
import type { OrganizationType } from '../model/auth.types';

interface RegisterForm {
  organizationType: OrganizationType;
  taxId: string;
  legalName: string;
  organizationName: string;
  organizationEmail: string;
  organizationPhone: string;
  organizationAddress: string;
  department: string;
  city: string;
  /* Quien es la organizacion: la naturaleza, de los dos; la actividad, solo
     del comprador. El banco y la cuenta se piden despues, en Mi empresa, junto
     con el certificado bancario que los respalda. */
  legalNature: LegalNature | '';
  buyerActivity: BuyerActivity | '';
  ipsSector: IpsSector | '';
  activityOther: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/* Campo de la organizacion que se copia a la cuenta en una persona natural. */
const ESPEJO: Partial<Record<keyof RegisterForm, 'name' | 'email'>> = {
  legalName: 'name',
  organizationEmail: 'email',
};

const INITIAL_FORM: RegisterForm = {
  organizationType: 'BUYER',
  taxId: '',
  legalName: '',
  organizationName: '',
  organizationEmail: '',
  organizationPhone: '',
  organizationAddress: '',
  department: '',
  city: '',
  legalNature: '',
  buyerActivity: '',
  ipsSector: '',
  activityOther: '',
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

type FormErrors = Partial<Record<keyof RegisterForm, string>>;

const validate = (form: RegisterForm): FormErrors => {
  const errors: FormErrors = {};

  const natural = form.legalNature === 'NATURAL_PERSON';
  const documento = natural ? 'La cédula' : 'El NIT';
  if (!form.taxId) errors.taxId = natural ? 'Ingresa el número de cédula' : 'Ingresa el NIT';
  else if (!isNitBase(form.taxId))
    errors.taxId = `${documento} va sin puntos ni dígito de verificación: de 6 a 10 cifras`;
  if (!form.legalName.trim())
    errors.legalName = natural ? 'Ingresa los nombres y apellidos' : 'Ingresa la razón social';
  if (!form.organizationName.trim()) errors.organizationName = 'Ingresa el nombre comercial';

  if (!form.organizationEmail.trim()) errors.organizationEmail = 'Ingresa el correo de contacto';
  else if (!isEmail(form.organizationEmail))
    errors.organizationEmail = 'El correo no tiene un formato válido';

  /* Telefono, direccion y ciudad son obligatorios: con ellos Suminia
     identifica a la empresa ante un control y la contacta para lo comercial.
     Fijo o celular, de 7 a 15 cifras; los espacios y guiones no cuentan. */
  const cifras = form.organizationPhone.replace(/\D/g, '').length;
  if (!form.organizationPhone.trim()) errors.organizationPhone = 'Ingresa el teléfono';
  else if (!/^\+?[\d\s().-]+$/.test(form.organizationPhone.trim()) || cifras < 7 || cifras > 15)
    errors.organizationPhone = 'El teléfono debe tener entre 7 y 15 dígitos';

  if (!form.organizationAddress.trim())
    errors.organizationAddress = 'Ingresa la dirección';
  if (!form.department) errors.department = 'Elige el departamento';
  if (!form.city) errors.city = 'Elige la ciudad';

  /* Nadie termina el registro sin decir quien es: sin ello Suminia no puede
     aprobarlo, ni saber que documentos pedirle. */
  if (!form.legalNature) errors.legalNature = 'Elige la naturaleza de tu organización';
  if (form.organizationType === 'BUYER') {
    if (!form.buyerActivity) errors.buyerActivity = 'Elige la actividad';
    if (form.buyerActivity === 'IPS' && !form.ipsSector)
      errors.ipsSector = 'Indica si la IPS es pública, mixta o privada';
    if (form.buyerActivity === 'OTHER' && !form.activityOther.trim())
      errors.activityOther = 'Describe la actividad';
  }

  if (!form.name.trim()) errors.name = 'Ingresa tu nombre';

  if (!form.email.trim()) errors.email = 'Ingresa tu correo electrónico';
  else if (!isEmail(form.email)) errors.email = 'El correo no tiene un formato válido';

  return { ...errors, ...validatePasswordFields(form) };
};

/* El registro tiene que caber en una pantalla, sin desplazarse. Por eso usa
   los campos estandar de la aplicacion —`form-control`, 45px— y no los
   subrayados del tema, que miden 70px mas su margen, y se reparte en tres
   columnas en escritorio, dos en tableta y una en movil. La cuenta del
   administrador son cuatro campos cortos: van en cuatro columnas.

   La ayuda y el error van debajo del campo. */

/* Los desplegables con `select.form-control`, como en el resto de la
   aplicacion: el `Input type='select'` de reactstrap pinta `form-select`, que
   el tema deja en 35px y sin la flecha propia, mas bajo que los campos de al
   lado. */
const Select = ({
  invalid,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) => (
  <select {...props} className={invalid ? 'form-control is-invalid' : 'form-control'} />
);
const FieldNote = ({ error, hint }: { error?: string; hint?: ReactNode }) =>
  error ? (
    <small className='field-note text-danger' title={error}>
      {error}
    </small>
  ) : (
    hint && <small className='field-note font-light'>{hint}</small>
  );

const Field = ({
  label,
  htmlFor,
  error,
  hint,
  lg = 4,
  xl,
  children,
}: {
  /* El titulo va siempre a la vista: un placeholder desaparece en cuanto se
     escribe o se pega un dato, y ya no se sabe que campo era. */
  label: string;
  htmlFor: string;
  error?: string;
  hint?: ReactNode;
  /* Columnas de las doce en escritorio; xl, si en pantalla ancha cambia. */
  lg?: number;
  xl?: number;
  children: ReactNode;
}) => (
  <Col xs={12} md={6} lg={lg} xl={xl ?? lg} className='register-field'>
    <label className='form-label' htmlFor={htmlFor}>
      {label}
    </label>
    {children}
    <FieldNote error={error} hint={hint} />
  </Col>
);

/* Una pregunta de dos opciones, con radios en linea como en Mi empresa: se
   ven las dos a la vez y se elige de un toque, sin abrir una lista. */
const ORGANIZATION_TYPE_OPTIONS: { value: OrganizationType; label: string }[] = [
  { value: 'BUYER', label: 'Comprador' },
  { value: 'SUPPLIER', label: 'Proveedor' },
];

function Choice<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  error,
  hint,
}: {
  legend: string;
  name: string;
  value: T | '';
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  error?: string;
  hint?: ReactNode;
}) {
  return (
    <Col xs={12} md={6} lg={4} className='register-field'>
      <fieldset>
        <legend className='form-label'>{legend}</legend>
        <div className='yes-no register-choice'>
          {options.map((option) => (
            <div className='form-check' key={option.value}>
              <input
                id={`${name}-${option.value}`}
                type='radio'
                name={name}
                className={error ? 'form-check-input is-invalid' : 'form-check-input'}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
              />
              <label className='form-check-label' htmlFor={`${name}-${option.value}`}>
                {option.label}
              </label>
            </div>
          ))}
        </div>
      </fieldset>
      <FieldNote error={error} hint={hint} />
    </Col>
  );
}

interface RegisterSectionProps {
  /* Lo que hace "Ya tengo cuenta". En la pagina basta con abrir el acceso; en
     el modal hay que cerrar antes el registro, que es una ruta. */
  onLogin?: () => void;
}

const RegisterSection = ({ onLogin }: RegisterSectionProps) => {
  const dispatch = useAppDispatch();
  const irAlAcceso = onLogin ?? (() => dispatch(LOGINMODAL()));
  const [register, { isLoading }] = useRegisterMutation();

  const [form, setForm] = useState<RegisterForm>(INITIAL_FORM);
  const natural = form.legalNature === 'NATURAL_PERSON';
  const [errors, setErrors] = useState<FormErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [registered, setRegistered] = useState<{
    email: string;
    company: string;
    type: OrganizationType;
  } | null>(null);

  /* En una persona natural, el titular del RUT y quien administra la cuenta
     casi siempre son la misma persona: su nombre y su correo se copian a la
     cuenta mientras quien se registra no los cambie alli. Si los cambia, es
     otra persona —una auxiliar de compras, por ejemplo— y deja de copiarse. */
  const [cuentaPropia, setCuentaPropia] = useState({ name: false, email: false });

  const handleChange =
    (field: keyof RegisterForm) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = event.target.value;
      const destino = ESPEJO[field];
      const copiar = natural && destino !== undefined && !cuentaPropia[destino];
      setForm((current) => ({ ...current, [field]: value, ...(copiar ? { [destino]: value } : {}) }));
      setErrors((current) => ({ ...current, [field]: undefined, ...(copiar ? { [destino]: undefined } : {}) }));
      if (field === 'name' || field === 'email') setCuentaPropia((current) => ({ ...current, [field]: true }));
      setGeneralError(null);
    };

  /* Cambia varios campos a la vez y limpia sus errores: elegir otra
     naturaleza vacia la actividad, que depende de ella. */
  const cambiar = (patch: Partial<RegisterForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      (Object.keys(patch) as (keyof RegisterForm)[]).forEach((key) => delete next[key]);
      return next;
    });
    setGeneralError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGeneralError(null);

    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      await register({
        organizationType: form.organizationType,
        taxId: withCheckDigit(form.taxId),
        legalName: form.legalName.trim(),
        organizationName: form.organizationName.trim(),
        organizationEmail: form.organizationEmail.trim(),
        organizationPhone: form.organizationPhone.trim(),
        organizationAddress: form.organizationAddress.trim(),
        city: form.city,
        department: form.department,
        legalNature: form.legalNature || undefined,
        ...(form.organizationType === 'BUYER' && {
          buyerActivity: form.buyerActivity || undefined,
          ipsSector: form.buyerActivity === 'IPS' ? form.ipsSector || undefined : undefined,
          activityOther:
            form.buyerActivity === 'OTHER' ? form.activityOther.trim() : undefined,
        }),
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      }).unwrap();

      setRegistered({
        email: form.email.trim(),
        company: form.organizationName.trim(),
        type: form.organizationType,
      });
      setForm(INITIAL_FORM);
      setCuentaPropia({ name: false, email: false });
      setErrors({});
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      setErrors(fieldErrors as FormErrors);

      if (Object.keys(fieldErrors).length === 0) {
        setGeneralError(
          extractErrorMessage(error, 'No se pudo completar el registro. Intenta de nuevo.'),
        );
      }
    }
  };

  if (registered) {
    return (
      <div className='login-section register-section'>
        <div className='materialContainer'>
          <div className='box'>
            <div className='login-title'>
              <h2>Revisa tu correo</h2>
            </div>
            <p className='register-lead'>
              Registramos a <strong>{registered.company}</strong> y enviamos un enlace de
              verificación a <strong>{registered.email}</strong>. Ábrelo para activar tu cuenta.
            </p>
            <p className='register-detail'>El enlace enviado a tu correo caduca en 2 horas.</p>
            {/* Que pasa despues, dicho en lo que le importa a cada uno: el
                proveedor quiere vender y el comprador, comprar. "Pendiente de
                aprobacion" y "operar" no decian ni que ni cuando. */}
            <p className='register-detail'>
              {registered.type === 'SUPPLIER'
                ? 'Tus productos quedarán publicados una vez Suminia complete la validación documental de tu empresa y de cada producto.'
                : 'Podrás generar órdenes de compra una vez Suminia complete la validación documental de tu organización.'}
            </p>
            <p>
              <a
                className='theme-color'
                style={{ cursor: 'pointer' }}
                onClick={irAlAcceso}
              >
                {authLabels.login}
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className='login-section register-section'>
      <div className='materialContainer'>
        <div className='box'>
          <div className='login-title'>
            <h2>{authLabels.register}</h2>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {/* Primero quien se registra: de la naturaleza depende como se
                identifica. Una persona natural no tiene razon social, y el NIT
                de su RUT es su cedula con el digito de verificacion. */}
            <p className='form-section-title'>Tipo de registro</p>
            <Row>
              <Choice
                legend='Tipo de cuenta'
                name='reg-tipo'
                value={form.organizationType}
                options={ORGANIZATION_TYPE_OPTIONS}
                hint={
                  form.organizationType === 'BUYER'
                    ? 'Clínica, hospital, laboratorio, IPS u otra institución.'
                    : 'Fabricante, importador o distribuidor.'
                }
                onChange={(organizationType) =>
                  cambiar({ organizationType, buyerActivity: '', ipsSector: '', activityOther: '' })
                }
              />

              <Choice
                legend='Naturaleza jurídica'
                name='reg-naturaleza'
                value={form.legalNature}
                options={LEGAL_NATURE_OPTIONS}
                error={errors.legalNature}
                hint={natural ? 'Se identifica con la cédula registrada en el RUT.' : undefined}
                onChange={(legalNature) => {
                  cambiar({ legalNature, buyerActivity: '', ipsSector: '', activityOther: '' });
                  /* Los errores de la identificacion hablaban de la otra
                     naturaleza: "la razon social" para quien ahora da su
                     nombre. Se retiran y se vuelven a validar al enviar. */
                  setErrors((current) => ({ ...current, taxId: undefined, legalName: undefined }));
                }}
              />

              {form.organizationType === 'BUYER' && (
                <>
                  <Field label='Actividad' htmlFor='reg-actividad' error={errors.buyerActivity}>
                    <Select
                      id='reg-actividad'
                      value={form.buyerActivity}
                      invalid={!!errors.buyerActivity}
                      disabled={!form.legalNature}
                      onChange={(event) =>
                        cambiar({
                          buyerActivity: event.target.value as BuyerActivity | '',
                          ipsSector: '',
                          activityOther: '',
                        })
                      }
                    >
                      <option value=''>
                        {form.legalNature ? 'Selecciona' : 'Primero la naturaleza'}
                      </option>
                      {form.legalNature &&
                        BUYER_ACTIVITY_OPTIONS[form.legalNature].map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                    </Select>
                  </Field>

                  {form.buyerActivity === 'IPS' && (
                    <Field label='Sector de la IPS' htmlFor='reg-sector' error={errors.ipsSector}>
                      <Select
                        id='reg-sector'
                        value={form.ipsSector}
                        invalid={!!errors.ipsSector}
                        onChange={(event) =>
                          cambiar({ ipsSector: event.target.value as IpsSector | '' })
                        }
                      >
                        <option value=''>Selecciona</option>
                        {IPS_SECTOR_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}

                  {form.buyerActivity === 'OTHER' && (
                    <Field
                      label='Actividad de la organización'
                      htmlFor='reg-actividad-otra'
                      error={errors.activityOther}
                    >
                      <Input
                        id='reg-actividad-otra'
                        type='text'
                        placeholder='¿A qué se dedica tu organización?'
                        value={form.activityOther}
                        invalid={!!errors.activityOther}
                        onChange={handleChange('activityOther')}
                      />
                    </Field>
                  )}
                </>
              )}
            </Row>

            <p className='form-section-title'>Datos de identificación</p>
            <Row>
              {/* El NIT sin puntos y, al lado, su digito de verificacion: lo
                  calcula la formula de la DIAN, de modo que no se escribe y no
                  se equivoca. Se guardan juntos, como en el RUT. */}
              <Field
                label={
                  natural ? 'Cédula y dígito de verificación' : 'NIT y dígito de verificación'
                }
                htmlFor='reg-nit'
                error={errors.taxId}
                hint={
                  isNitBase(form.taxId) &&
                  `${natural ? 'NIT del RUT' : 'NIT completo'}: ${withCheckDigit(form.taxId)}`
                }
              >
                <div className='nit-field'>
                  <Input
                    id='reg-nit'
                    type='text'
                    inputMode='numeric'
                    placeholder='Sin puntos'
                    aria-label={
                      natural
                        ? 'Cédula sin puntos ni dígito de verificación'
                        : 'NIT sin puntos ni dígito de verificación'
                    }
                    maxLength={10}
                    value={form.taxId}
                    onChange={(event) => {
                      const cifras = event.target.value.replace(/\D/g, '');
                      setForm((current) => ({ ...current, taxId: cifras }));
                      setErrors((current) => ({ ...current, taxId: undefined }));
                      setGeneralError(null);
                    }}
                    invalid={!!errors.taxId}
                  />
                  <Input
                    type='text'
                    className='nit-check-digit'
                    aria-label='Dígito de verificación'
                    title='Dígito de verificación, calculado con la fórmula de la DIAN'
                    placeholder='DV'
                    value={isNitBase(form.taxId) ? String(nitCheckDigit(form.taxId)) : ''}
                    readOnly
                    tabIndex={-1}
                  />
                </div>
              </Field>

              <Field
                label={natural ? 'Nombres y apellidos del titular' : 'Razón social'}
                htmlFor='reg-razon'
                error={errors.legalName}
              >
                <Input
                  id='reg-razon'
                  type='text'
                  value={form.legalName}
                  onChange={handleChange('legalName')}
                  invalid={!!errors.legalName}
                />
              </Field>

              <Field
                label='Nombre comercial'
                htmlFor='reg-nombre-comercial'
                error={errors.organizationName}
              >
                <Input
                  id='reg-nombre-comercial'
                  type='text'
                  value={form.organizationName}
                  onChange={handleChange('organizationName')}
                  invalid={!!errors.organizationName}
                />
              </Field>

              <Field
                label='Correo de contacto'
                htmlFor='reg-correo-empresa'
                error={errors.organizationEmail}
              >
                <Input
                  id='reg-correo-empresa'
                  type='email'
                  value={form.organizationEmail}
                  onChange={handleChange('organizationEmail')}
                  invalid={!!errors.organizationEmail}
                />
              </Field>

              <Field label='Teléfono' htmlFor='reg-telefono' error={errors.organizationPhone}>
                <Input
                  id='reg-telefono'
                  type='tel'
                  placeholder='Fijo o celular'
                  value={form.organizationPhone}
                  onChange={handleChange('organizationPhone')}
                  invalid={!!errors.organizationPhone}
                />
              </Field>

              <Field label='Dirección' htmlFor='reg-direccion' error={errors.organizationAddress}>
                <Input
                  id='reg-direccion'
                  type='text'
                  value={form.organizationAddress}
                  onChange={handleChange('organizationAddress')}
                  invalid={!!errors.organizationAddress}
                />
              </Field>

              {/* De la lista del DANE: el departamento y la ciudad dentro de el. */}
              <Field label='Departamento' htmlFor='reg-departamento' error={errors.department}>
                <DepartmentSelect
                  className={errors.department ? 'form-control is-invalid' : undefined}
                  id='reg-departamento'
                  placeholder='Selecciona'
                  value={form.department}
                  onChange={(department) => {
                    setForm((current) => ({ ...current, department, city: '' }));
                    setErrors((current) => ({ ...current, department: undefined }));
                  }}
                />
              </Field>

              <Field label='Ciudad' htmlFor='reg-ciudad' error={errors.city}>
                <CitySelect
                  className={errors.city ? 'form-control is-invalid' : undefined}
                  id='reg-ciudad'
                  placeholder='Selecciona'
                  department={form.department}
                  value={form.city}
                  onChange={(city) => {
                    setForm((current) => ({ ...current, city }));
                    setErrors((current) => ({ ...current, city: undefined }));
                  }}
                />
              </Field>
            </Row>

            <p className='form-section-title'>Tu cuenta de administrador</p>
            <Row className='register-account'>
              <Field
                label='Tu nombre completo'
                htmlFor='reg-nombre'
                error={errors.name}
                hint='Persona que administrará la cuenta.'
                lg={6}
                xl={3}
              >
                <Input
                  id='reg-nombre'
                  type='text'
                  value={form.name}
                  onChange={handleChange('name')}
                  invalid={!!errors.name}
                />
              </Field>

              <Field
                label='Correo de acceso'
                htmlFor='reg-correo'
                error={errors.email}
                hint='Con este correo ingresarás a Suminia.'
                lg={6}
                xl={3}
              >
                <Input
                  id='reg-correo'
                  type='email'
                  value={form.email}
                  onChange={handleChange('email')}
                  invalid={!!errors.email}
                />
              </Field>

              <Field
                label='Contraseña'
                htmlFor='reg-contrasena'
                error={errors.password}
                hint={`${STRONG_PASSWORD_HINT}.`}
                lg={6}
                xl={3}
              >
                <PasswordField
                  id='reg-contrasena'
                  autoComplete='new-password'
                  value={form.password}
                  onChange={handleChange('password')}
                  invalid={!!errors.password}
                />
              </Field>

              <Field
                label='Confirmar contraseña'
                htmlFor='reg-confirmar'
                error={errors.confirmPassword}
                lg={6}
                xl={3}
              >
                <PasswordField
                  id='reg-confirmar'
                  autoComplete='new-password'
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  invalid={!!errors.confirmPassword}
                />
              </Field>
            </Row>

            {generalError && <p className='text-danger mt-3 mb-0'>{generalError}</p>}

            <div className='button login'>
              <SubmitButton isLoading={isLoading} loadingLabel={authLabels.registering}>
                {authLabels.signUp}
              </SubmitButton>
            </div>
          </form>

          <p>
            <a
              className='theme-color'
              style={{ cursor: 'pointer' }}
              onClick={irAlAcceso}
            >
              {authLabels.alreadyHaveAccount}
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterSection;
