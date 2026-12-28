import type { BuyerActivity, IpsSector, LegalNature } from '@/shared/lib/buyerProfile';
import { isNitBase, withCheckDigit } from '@/shared/lib/nit';
import { isEmail } from '@/shared/lib/validators';

import { validatePasswordFields } from './passwordForm';
import type { OrganizationType, RegisterRequest } from '../model/auth.types';

/* Los datos del registro, su validacion y como se envian. Aparte de la pantalla
   porque el formulario va por pasos y cada uno valida solo lo suyo. */

export interface RegisterForm {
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
export const ESPEJO: Partial<Record<keyof RegisterForm, 'name' | 'email'>> = {
  legalName: 'name',
  organizationEmail: 'email',
};

export const INITIAL_FORM: RegisterForm = {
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

export type FormErrors = Partial<Record<keyof RegisterForm, string>>;

export const validateRegister = (form: RegisterForm): FormErrors => {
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

/* Los tres pasos y los campos de cada uno. Sirven para validar antes de avanzar
   y para volver al paso donde esta el campo que rechazo el backend. */
export const REGISTER_STEPS: { title: string; fields: (keyof RegisterForm)[] }[] = [
  {
    title: 'Tipo de cuenta',
    fields: ['organizationType', 'legalNature', 'buyerActivity', 'ipsSector', 'activityOther'],
  },
  {
    title: 'Datos de identificación',
    fields: [
      'taxId',
      'legalName',
      'organizationName',
      'organizationEmail',
      'organizationPhone',
      'organizationAddress',
      'department',
      'city',
    ],
  },
  {
    title: 'Cuenta de administrador',
    fields: ['name', 'email', 'password', 'confirmPassword'],
  },
];

export const errorsOfStep = (errors: FormErrors, step: number): FormErrors =>
  Object.fromEntries(
    Object.entries(errors).filter(
      ([field, message]) =>
        message && REGISTER_STEPS[step].fields.includes(field as keyof RegisterForm),
    ),
  );

/** El primer paso con algun error, o -1 si no hay ninguno. */
export const firstStepWithErrors = (errors: FormErrors): number =>
  REGISTER_STEPS.findIndex((_, step) => Object.keys(errorsOfStep(errors, step)).length > 0);

export const toRegisterRequest = (form: RegisterForm): RegisterRequest => ({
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
    activityOther: form.buyerActivity === 'OTHER' ? form.activityOther.trim() : undefined,
  }),
  name: form.name.trim(),
  email: form.email.trim(),
  password: form.password,
});
