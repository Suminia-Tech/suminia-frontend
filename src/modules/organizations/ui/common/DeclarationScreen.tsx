'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'react-toastify';

import { COMMERCIAL_COMMITMENTS_PATH, DATA_POLICY_PATH } from '@/shared/config/legal';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { PageHeader, PageSkeleton, Panel } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import { useSaveBuyerDeclarationMutation } from '../../api/buyersApi';
import {
  useAcceptCommercialCommitmentsMutation,
  useSaveSupplierDeclarationMutation,
} from '../../api/suppliersApi';
import { useOrganizationDetail, type OrganizationKind } from '../../hooks/useOrganizationAdmin';
import {
  DATA_POLICY_TEXT,
  DECLARATION_TITLE,
  INTERNATIONAL_OPERATION_OPTIONS,
  LAWFUL_ORIGIN,
  LAWFUL_USE,
  LISTED_CURRENCIES,
  LISTS_AUTHORIZATION,
  MARKETING_TEXT,
  PEP_QUESTION,
  SUPPORT_EMAIL,
  TRUTHFUL_INFORMATION,
} from '../../lib/supplierDeclaration';
import type {
  InternationalOperationType,
  Organization,
  SupplierDeclaration,
} from '../../model/organization.types';
import type { SaveSupplierDeclarationRequest } from '../../model/supplier.types';
import { hasBeneficialOwners } from '../../lib/commercialProfile';
import BeneficialOwnersDocument from './BeneficialOwnersDocument';
import BeneficialOwnersFields, {
  emptyOwner,
  ownerErrorsOf,
  parseOwnership,
  toOwnerValues,
  type OwnersMode,
  type OwnerValues,
} from './BeneficialOwnersFields';
import DeclarationSummaryPanel from './DeclarationSummaryPanel';

/* La declaracion de autocontrol de riesgos (antes SAGRILAFT) que proveedores
   y compradores firman para que Suminia los apruebe. Es la misma a los dos
   lados: Suminia responde por con quien negocian las dos puntas.

   Se llena mientras la solicitud esta pendiente. Despues queda fija: Suminia
   aprobo sobre lo que ahi decia, y cambiarla por cuenta propia dejaria la
   aprobacion apoyada en algo distinto de lo que se reviso. El backend lo hace
   cumplir; aqui solo se evita ofrecer un formulario que acabaria en 403. */

type YesNo = '' | 'yes' | 'no';

interface DeclarationValues {
  lawfulOrigin: boolean;
  fundsOrigin: string;
  lawfulUse: boolean;
  listsAuthorization: boolean;
  truthfulInformation: boolean;
  isPep: YesNo;
  internationalOperations: YesNo;
  internationalOperationTypes: InternationalOperationType[];
  otherOperation: string;
  operationCountries: string;
  currencies: string[];
  otherCurrency: string;
  dataPolicy: boolean;
  /* Solo el proveedor. */
  commercialCommitments: boolean;
  marketingConsent: boolean;
  beneficialOwnersMode: OwnersMode;
  beneficialOwners: OwnerValues[];
}

type Errors = Partial<Record<keyof DeclarationValues, string>>;

const toYesNo = (value: boolean | undefined): YesNo =>
  value === undefined ? '' : value ? 'yes' : 'no';

/* Una declaracion ya enviada vuelve con las casillas marcadas: se aceptaron al
   enviarla, y volver a pedirlas al corregir un dato seria fingir que no. */
const toValues = (
  declaration: SupplierDeclaration | null | undefined,
  hasOwnersDocument: boolean,
): DeclarationValues => {
  const listed = (declaration?.currencies ?? []).filter((currency) =>
    (LISTED_CURRENCIES as readonly string[]).includes(currency),
  );
  const other = (declaration?.currencies ?? []).filter(
    (currency) => !(LISTED_CURRENCIES as readonly string[]).includes(currency),
  );

  return {
    lawfulOrigin: Boolean(declaration),
    fundsOrigin: declaration?.fundsOrigin ?? '',
    lawfulUse: Boolean(declaration),
    listsAuthorization: Boolean(declaration),
    truthfulInformation: Boolean(declaration),
    isPep: toYesNo(declaration?.isPep),
    internationalOperations: toYesNo(declaration?.internationalOperations),
    internationalOperationTypes: declaration?.internationalOperationTypes ?? [],
    otherOperation: declaration?.otherOperation ?? '',
    operationCountries: declaration?.operationCountries ?? '',
    currencies: listed,
    otherCurrency: other.join(', '),
    /* Desmarcada siempre: cada envio vuelve a sellar la aceptacion, y una
       casilla de consentimiento no se entrega marcada. La comercial conserva
       lo que la empresa eligio la ultima vez. */
    dataPolicy: false,
    commercialCommitments: Boolean(declaration?.commercialCommitmentsAcceptedAt),
    marketingConsent: declaration?.marketingConsent ?? false,
    /* Una declaracion enviada sin filas y con el documento subido eligio
       adjuntarlo; cualquier otra arranca diligenciando, con una fila. */
    beneficialOwnersMode:
      declaration && !declaration.beneficialOwners?.length && hasOwnersDocument
        ? 'DOCUMENT'
        : 'MANUAL',
    beneficialOwners: declaration?.beneficialOwners?.length
      ? declaration.beneficialOwners.map(toOwnerValues)
      : [emptyOwner()],
  };
};

const MUST_ACCEPT = 'Debes aceptar esta declaración para continuar.';

const validate = (
  values: DeclarationValues,
  kind: OrganizationKind,
  hasOwnersDocument: boolean,
): Errors => {
  const errors: Errors = {};

  if (!values.lawfulOrigin) errors.lawfulOrigin = MUST_ACCEPT;
  if (!values.fundsOrigin.trim()) {
    errors.fundsOrigin = 'Indica de qué actividades provienen los recursos.';
  }
  if (!values.lawfulUse) errors.lawfulUse = MUST_ACCEPT;
  if (!values.listsAuthorization) errors.listsAuthorization = MUST_ACCEPT;
  if (!values.truthfulInformation) errors.truthfulInformation = MUST_ACCEPT;
  if (!values.isPep) errors.isPep = 'Responde sí o no.';
  if (!values.internationalOperations) errors.internationalOperations = 'Responde sí o no.';

  if (values.internationalOperations === 'yes') {
    if (values.internationalOperationTypes.length === 0) {
      errors.internationalOperationTypes = 'Marca qué tipo de operaciones realizas.';
    }
    if (values.internationalOperationTypes.includes('OTHER') && !values.otherOperation.trim()) {
      errors.otherOperation = 'Describe las otras operaciones.';
    }
    if (!values.operationCountries.trim()) {
      errors.operationCountries = 'Indica los principales países con los que operas.';
    }
    if (values.currencies.length === 0 && !values.otherCurrency.trim()) {
      errors.currencies = 'Indica las monedas que utilizas.';
    }
  }

  if (values.beneficialOwnersMode === 'DOCUMENT') {
    if (!hasOwnersDocument) {
      errors.beneficialOwners = 'Adjunta el documento que identifica a los beneficiarios finales.';
    }
  } else if (values.beneficialOwners.length === 0) {
    errors.beneficialOwners = 'Agrega al menos un beneficiario final.';
  } else if (Object.keys(ownerErrorsOf(values.beneficialOwners)).length > 0) {
    errors.beneficialOwners = 'Revisa los datos de los beneficiarios finales.';
  }

  if (!values.dataPolicy) {
    errors.dataPolicy = 'Debes aceptar la política de tratamiento de datos para continuar.';
  }

  if (kind === 'supplier' && !values.commercialCommitments) {
    errors.commercialCommitments =
      'Debes aceptar los compromisos comerciales de Suminia para continuar.';
  }

  return errors;
};

const FieldError = ({ message }: { message?: string }) =>
  message ? <small className='text-danger d-block'>{message}</small> : null;

/* Una declaracion que se acepta con una casilla: el titulo arriba, el texto
   completo debajo, y la casilla ata las dos cosas. Sin titulo, el texto solo,
   como en las autorizaciones de datos. */
const DeclarationCheck = ({
  id,
  title,
  text,
  checked,
  onChange,
  error,
}: {
  id: string;
  title?: string;
  text: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}) => (
  <div className='declaration-item'>
    <div className='form-check'>
      <input
        id={id}
        type='checkbox'
        className='form-check-input'
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label className='form-check-label' htmlFor={id}>
        {title && <strong>{title}</strong>}
        <span className={title ? 'font-light d-block' : 'd-block'}>{text}</span>
      </label>
    </div>
    <FieldError message={error} />
  </div>
);

const YesNoField = ({
  name,
  value,
  onChange,
}: {
  name: string;
  value: YesNo;
  onChange: (value: YesNo) => void;
}) => (
  <div className='yes-no'>
    {(
      [
        { value: 'yes', label: 'Sí' },
        { value: 'no', label: 'No' },
      ] as const
    ).map((option) => (
      <div className='form-check' key={option.value}>
        <input
          id={`${name}-${option.value}`}
          type='radio'
          name={name}
          className='form-check-input'
          checked={value === option.value}
          onChange={() => onChange(option.value)}
        />
        <label className='form-check-label' htmlFor={`${name}-${option.value}`}>
          {option.label}
        </label>
      </div>
    ))}
  </div>
);

const SupportLink = () => (
  <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Cambio en la declaración de autocontrol')}`}>
    {SUPPORT_EMAIL}
  </a>
);

/* El envio de cada lado del marketplace. Los dos hooks se llaman siempre
   —las reglas de los hooks no dejan elegir uno— y se usa el que toca. */
const useSaveDeclaration = (kind: OrganizationKind) => {
  const [saveSupplier, supplierState] = useSaveSupplierDeclarationMutation();
  const [saveBuyer, buyerState] = useSaveBuyerDeclarationMutation();
  const save = (organizationId: string, data: SaveSupplierDeclarationRequest) =>
    kind === 'supplier'
      ? saveSupplier({ supplierId: organizationId, data }).unwrap()
      : saveBuyer({ buyerId: organizationId, data }).unwrap();
  return {
    save,
    isLoading: kind === 'supplier' ? supplierState.isLoading : buyerState.isLoading,
  };
};

const DeclarationForm = ({
  kind,
  organization: supplier,
}: {
  kind: OrganizationKind;
  organization: Organization;
}) => {
  /* El documento ya subido: decide con que modo se abre una declaracion
     enviada, y si el modo documento esta completo. */
  const hasOwnersDocument = hasBeneficialOwners({ documents: supplier.documents });
  const [values, setValues] = useState<DeclarationValues>(() =>
    toValues(supplier.declaration, hasOwnersDocument),
  );
  /* Los errores de cada accionista se muestran despues del primer intento de
     enviar, no mientras se escribe. */
  const [intentado, setIntentado] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const { save, isLoading } = useSaveDeclaration(kind);

  const set = <K extends keyof DeclarationValues>(field: K, value: DeclarationValues[K]) =>
    setValues((current) => ({ ...current, [field]: value }));

  const toggle = <K extends 'internationalOperationTypes' | 'currencies'>(
    field: K,
    option: DeclarationValues[K][number],
  ) =>
    setValues((current) => {
      const list = current[field] as DeclarationValues[K][number][];
      return {
        ...current,
        [field]: list.includes(option)
          ? list.filter((item) => item !== option)
          : [...list, option],
      };
    });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    setIntentado(true);
    event.preventDefault();
    setServerError(null);

    const nextErrors = validate(values, kind, hasOwnersDocument);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Revisa los campos marcados antes de enviar.');
      return;
    }

    const international = values.internationalOperations === 'yes';
    const otherCurrencies = values.otherCurrency
      .split(',')
      .map((currency) => currency.trim().toUpperCase())
      .filter(Boolean);

    try {
      await save(supplier.id, {
          lawfulOrigin: true,
          lawfulUse: true,
          listsAuthorization: true,
          truthfulInformation: true,
          dataPolicy: true,
          ...(kind === 'supplier' && { commercialCommitments: true as const }),
          fundsOrigin: values.fundsOrigin.trim(),
          isPep: values.isPep === 'yes',
          internationalOperations: international,
          internationalOperationTypes: international ? values.internationalOperationTypes : [],
          otherOperation:
            international && values.internationalOperationTypes.includes('OTHER')
              ? values.otherOperation.trim()
              : null,
          operationCountries: international ? values.operationCountries.trim() : null,
          currencies: international ? [...values.currencies, ...otherCurrencies] : [],
          marketingConsent: values.marketingConsent,
          /* Con el documento adjunto no viajan filas: los beneficiarios
             estan en el documento, y el backend comprueba que este. */
          beneficialOwners:
            values.beneficialOwnersMode === 'DOCUMENT'
              ? []
              : values.beneficialOwners.map((owner) => {
                  const porParticipacion = owner.criteria.includes('OWNERSHIP');
                  return {
                    name: owner.name.trim(),
                    idType: owner.idType,
                    idNumber: owner.idNumber.trim(),
                    nationality: owner.nationality,
                    criteria: owner.criteria,
                    ownership: porParticipacion ? parseOwnership(owner.ownership) : null,
                    isPep: owner.isPep === 'yes',
                  };
                }),
      });
      toast.success(supplier.declaration ? 'Declaración actualizada' : 'Declaración enviada');
    } catch (err) {
      setServerError(extractErrorMessage(err, 'No se pudo enviar la declaración.'));
    }
  };

  const international = values.internationalOperations === 'yes';

  return (
    <form className='declaration-form' onSubmit={handleSubmit} noValidate>
      <div className='alert alert-info'>
        Suminia necesita esta declaración para aprobar tu empresa. Puedes corregirla
        mientras tu solicitud está en revisión; una vez aprobada, para cambiarla escribe
        a <SupportLink />.
      </div>

      <Panel title='Origen y uso de los recursos'>
        <DeclarationCheck
          id='declaracion-origen'
          title={LAWFUL_ORIGIN.title}
          text={LAWFUL_ORIGIN.text}
          checked={values.lawfulOrigin}
          onChange={(checked) => set('lawfulOrigin', checked)}
          error={errors.lawfulOrigin}
        />

        <div className='declaration-item'>
          <label className='form-label' htmlFor='declaracion-fondos'>
            <strong>Origen de fondos</strong>
          </label>
          <p className='font-light mb-2'>
            Los recursos o bienes que posee la empresa provienen de las siguientes
            actividades (detalle la ocupación, oficio, actividad o negocio):
          </p>
          <textarea
            id='declaracion-fondos'
            className='form-control'
            rows={3}
            maxLength={500}
            value={values.fundsOrigin}
            onChange={(event) => set('fundsOrigin', event.target.value)}
          />
          <FieldError message={errors.fundsOrigin} />
        </div>

        <DeclarationCheck
          id='declaracion-uso'
          title={LAWFUL_USE.title}
          text={LAWFUL_USE.text}
          checked={values.lawfulUse}
          onChange={(checked) => set('lawfulUse', checked)}
          error={errors.lawfulUse}
        />
      </Panel>

      <Panel title='Listas y veracidad de la información'>
        <DeclarationCheck
          id='declaracion-listas'
          title={LISTS_AUTHORIZATION.title}
          text={LISTS_AUTHORIZATION.text}
          checked={values.listsAuthorization}
          onChange={(checked) => set('listsAuthorization', checked)}
          error={errors.listsAuthorization}
        />
        <DeclarationCheck
          id='declaracion-veraz'
          title={TRUTHFUL_INFORMATION.title}
          text={TRUTHFUL_INFORMATION.text}
          checked={values.truthfulInformation}
          onChange={(checked) => set('truthfulInformation', checked)}
          error={errors.truthfulInformation}
        />
      </Panel>

      <Panel title='Personas Expuestas Políticamente (PEP)'>
        <fieldset>
          <legend className='form-label'>{PEP_QUESTION}</legend>
          <YesNoField name='declaracion-pep' value={values.isPep} onChange={(v) => set('isPep', v)} />
          <FieldError message={errors.isPep} />
        </fieldset>
      </Panel>

      <BeneficialOwnersFields
        mode={values.beneficialOwnersMode}
        onModeChange={(mode) => set('beneficialOwnersMode', mode)}
        owners={values.beneficialOwners}
        onChange={(owners) => set('beneficialOwners', owners)}
        errors={intentado ? ownerErrorsOf(values.beneficialOwners) : {}}
        emptyError={intentado ? errors.beneficialOwners : undefined}
        document={
          <BeneficialOwnersDocument
            kind={kind}
            organizationId={supplier.id}
            documents={supplier.documents ?? []}
          />
        }
      />

      <Panel title='Operaciones internacionales'>
        <div className='form-grid'>
          <fieldset className='form-grid-full'>
            <legend className='form-label'>
              ¿Realiza operaciones internacionales o en moneda extranjera?
            </legend>
            <YesNoField
              name='declaracion-internacional'
              value={values.internationalOperations}
              onChange={(v) => set('internationalOperations', v)}
            />
            <FieldError message={errors.internationalOperations} />
          </fieldset>

          {/* El detalle solo si opera afuera: a quien contesta "no" no se le
              pregunta con que paises. */}
          {international && (
            <>
              <fieldset className='form-grid-full'>
                <legend className='form-label'>¿Qué tipo de operaciones realiza?</legend>
                <div className='check-grid'>
                  {INTERNATIONAL_OPERATION_OPTIONS.map((option) => (
                    <div className='form-check' key={option.value}>
                      <input
                        id={`declaracion-operacion-${option.value}`}
                        type='checkbox'
                        className='form-check-input'
                        checked={values.internationalOperationTypes.includes(option.value)}
                        onChange={() => toggle('internationalOperationTypes', option.value)}
                      />
                      <label
                        className='form-check-label'
                        htmlFor={`declaracion-operacion-${option.value}`}
                      >
                        {option.label}
                      </label>
                    </div>
                  ))}
                </div>
                <FieldError message={errors.internationalOperationTypes} />
              </fieldset>

              {values.internationalOperationTypes.includes('OTHER') && (
                <div className='form-grid-full'>
                  <label className='form-label' htmlFor='declaracion-otras'>
                    ¿Qué otras operaciones?
                  </label>
                  <input
                    id='declaracion-otras'
                    type='text'
                    className='form-control'
                    maxLength={255}
                    value={values.otherOperation}
                    onChange={(event) => set('otherOperation', event.target.value)}
                  />
                  <FieldError message={errors.otherOperation} />
                </div>
              )}

              <div className='form-grid-full'>
                <label className='form-label' htmlFor='declaracion-paises'>
                  Principales países con los que opera
                </label>
                <input
                  id='declaracion-paises'
                  type='text'
                  className='form-control'
                  maxLength={500}
                  placeholder='Estados Unidos, China, México'
                  value={values.operationCountries}
                  onChange={(event) => set('operationCountries', event.target.value)}
                />
                <FieldError message={errors.operationCountries} />
              </div>

              <fieldset className='form-grid-full'>
                <legend className='form-label'>Monedas utilizadas</legend>
                <div className='currency-row'>
                  {LISTED_CURRENCIES.map((currency) => (
                    <div className='form-check' key={currency}>
                      <input
                        id={`declaracion-moneda-${currency}`}
                        type='checkbox'
                        className='form-check-input'
                        checked={values.currencies.includes(currency)}
                        onChange={() => toggle('currencies', currency)}
                      />
                      <label
                        className='form-check-label'
                        htmlFor={`declaracion-moneda-${currency}`}
                      >
                        {currency}
                      </label>
                    </div>
                  ))}
                  <input
                    type='text'
                    className='form-control'
                    aria-label='Otras monedas'
                    placeholder='Otra (p. ej. CNY, MXN)'
                    value={values.otherCurrency}
                    onChange={(event) => set('otherCurrency', event.target.value)}
                  />
                </div>
                <FieldError message={errors.currencies} />
              </fieldset>
            </>
          )}
        </div>
      </Panel>

      {/* Solo el proveedor: lo que acepta para operar con Suminia. El texto
          completo, en su propia pagina, como la politica de datos. */}
      {kind === 'supplier' && (
        <Panel title='Compromisos comerciales'>
          <DeclarationCheck
            id='declaracion-compromisos'
            title='Compromisos comerciales para proveedores'
            text={COMMITMENTS_TEXT}
            checked={values.commercialCommitments}
            onChange={(checked) => set('commercialCommitments', checked)}
            error={errors.commercialCommitments}
          />
        </Panel>
      )}

      <Panel title='Autorización para el tratamiento de datos personales'>
        <div className='declaration-consents'>
          <DeclarationCheck
            id='declaracion-datos'
            text={
              <>
                {DATA_POLICY_TEXT.before}
                {/* En otra pestaña: abrirla aqui perderia lo que ya se lleno. */}
                <a href={DATA_POLICY_PATH} target='_blank' rel='noreferrer'>
                  {DATA_POLICY_TEXT.link}
                </a>
                {DATA_POLICY_TEXT.after}
              </>
            }
            checked={values.dataPolicy}
            onChange={(checked) => set('dataPolicy', checked)}
            error={errors.dataPolicy}
          />
          <DeclarationCheck
            id='declaracion-comunicaciones'
            text={MARKETING_TEXT}
            checked={values.marketingConsent}
            onChange={(checked) => set('marketingConsent', checked)}
          />
        </div>
      </Panel>

      {serverError && <div className='alert alert-danger'>{serverError}</div>}

      <div className='form-actions is-sticky'>
        <button type='submit' className='btn btn-primary' disabled={isLoading}>
          {isLoading
            ? 'Enviando...'
            : supplier.declaration
              ? 'Actualizar declaración'
              : 'Enviar declaración'}
        </button>
      </div>
    </form>
  );
};

/* El texto de la casilla, el mismo en el formulario y en la aceptacion
   aparte. */
const COMMITMENTS_TEXT = (
  <>
    He leído y acepto los{' '}
    <a href={COMMERCIAL_COMMITMENTS_PATH} target='_blank' rel='noreferrer'>
      compromisos comerciales de Suminia para proveedores
    </a>
    . Cuento con autorización para aceptarlos en nombre de mi empresa.
  </>
);

/* El proveedor ya revisado no reescribe su declaracion, pero si acepta los
   compromisos comerciales, que se publicaron despues de que firmara. */
const CommercialCommitmentsAcceptance = ({ supplierId }: { supplierId: string }) => {
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accept, { isLoading }] = useAcceptCommercialCommitmentsMutation();

  const submit = async () => {
    if (!checked) {
      setError('Debes aceptar los compromisos comerciales de Suminia para continuar.');
      return;
    }
    setError(null);
    try {
      await accept({ supplierId }).unwrap();
      toast.success('Compromisos comerciales aceptados');
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudieron aceptar los compromisos.'));
    }
  };

  return (
    <Panel
      title='Compromisos comerciales'
      description='Suminia publicó los compromisos que aceptan sus proveedores para operar en la plataforma. Revísalos y acéptalos.'
    >
      <div className='declaration-form'>
        <DeclarationCheck
          id='aceptar-compromisos'
          title='Compromisos comerciales para proveedores'
          text={COMMITMENTS_TEXT}
          checked={checked}
          onChange={setChecked}
          error={error ?? undefined}
        />
      </div>
      <button
        type='button'
        className='btn btn-primary btn-sm mt-3'
        disabled={isLoading}
        onClick={() => void submit()}
      >
        {isLoading ? 'Guardando...' : 'Aceptar compromisos'}
      </button>
    </Panel>
  );
};

export const DeclarationScreen = ({ kind }: { kind: OrganizationKind }) => {
  const user = useAppSelector((state) => state.auth.user);
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const organizationId = user?.organizationId ?? null;

  const { data, isLoading, isError, error } = useOrganizationDetail(
    kind,
    organizationId as string,
    { skip: !organizationId },
  );

  const header = (
    <PageHeader
      title='Declaración de autocontrol'
      description={`${DECLARATION_TITLE} (anteriormente SAGRILAFT).`}
    />
  );

  if (!hydrated || isLoading) {
    return <PageSkeleton variant='form' />;
  }

  if (!organizationId) {
    return <div className='alert alert-secondary'>Tu cuenta no está asociada a ninguna empresa.</div>;
  }

  if (isError || !data) {
    return (
      <div className='alert alert-danger'>
        {extractErrorMessage(error, 'No se pudo cargar la declaración.')}
      </div>
    );
  }

  const supplier = data.data;

  /* Se llena mientras la empresa esta pendiente, y tambien si ya fue
     revisada sin haberla enviado: es un requisito y se cumple igual. */
  if (supplier.status === 'PENDING' || !supplier.declaration) {
    return (
      <>
        {header}
        {/* La key remonta el formulario con lo guardado tras enviarlo. */}
        <DeclarationForm
          key={supplier.declaration?.updatedAt ?? 'nueva'}
          kind={kind}
          organization={supplier}
        />
      </>
    );
  }

  return (
    <>
      {header}
      <div className='alert alert-secondary'>
        Tu empresa ya fue revisada con esta declaración. Para cambiar algo, escribe a{' '}
        <SupportLink /> contándonos qué hay que modificar.
      </div>
      {kind === 'supplier' && !supplier.declaration.commercialCommitmentsAcceptedAt && (
        <CommercialCommitmentsAcceptance supplierId={supplier.id} />
      )}
      <DeclarationSummaryPanel
        declaration={supplier.declaration}
        title='Lo que declaraste'
        showCommercialCommitments={kind === 'supplier'}
        ownersInDocument={hasBeneficialOwners({ documents: supplier.documents })}
      />
    </>
  );
};

export const SupplierDeclarationScreen = () => <DeclarationScreen kind='supplier' />;
export const BuyerDeclarationScreen = () => <DeclarationScreen kind='buyer' />;

export default DeclarationScreen;
