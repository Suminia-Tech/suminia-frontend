'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatPesos } from '@/shared/lib/shippingTerms';

import { useSaveShippingRatesMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  RATE_OPTIONS,
  emptyRateRule,
  ratesErrors,
  toRatesForm,
  toRatesRequest,
  type RateRuleValues,
} from '../../../lib/logistics';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { RateFields } from './RuleFields';
import RuleModal from './RuleModal';
import RuleTable, { type RuleColumn } from './RuleTable';

const pesos = (s: string) => (s.trim() && Number(s) >= 0 ? formatPesos(Number(s)) : '—');

const COLUMNAS: RuleColumn<RateRuleValues>[] = [
  {
    header: 'Modalidad',
    render: (r) =>
      r.shipping === 'FREE' ? (
        <span className='status-pill status-success'>Envío gratuito</span>
      ) : (
        <span className='font-light'>
          {RATE_OPTIONS.find((o) => o.value === r.shipping)?.label ?? '—'}
        </span>
      ),
  },
  {
    header: 'Envío gratuito desde',
    className: 'num',
    render: (r) =>
      r.shipping === 'FREE_FROM_AMOUNT' ? (
        pesos(r.freeShippingFrom)
      ) : (
        <span className='font-light'>No aplica</span>
      ),
  },
  {
    header: 'Tarifa de envío',
    className: 'num',
    render: (r) => <strong>{r.shipping === 'FREE' ? formatPesos(0) : pesos(r.shippingCost)}</strong>,
  },
];

export const ShippingRatesScreen = () => {
  const router = useRouter();
  const { organizationId, logistics, canEdit, isLoading, isError, error } =
    useSupplierLogistics();
  const { form, setForm, dirty, discardDraft } = useLogisticsForm('rates', logistics, toRatesForm);
  const { drafts } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveShippingRatesMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  /* Los grupos de Cobertura, con lo que se este editando alli. */
  const grupos = drafts.coverage?.groups ?? logistics?.groups ?? [];
  const errores = ratesErrors(form, grupos);
  const hayErrores = Boolean(errores.general) || Object.keys(errores.rules).length > 0;

  /* La regla que se agrega o edita en el modal; nueva si su key no esta en
     la lista. El error se muestra despues del primer intento de aceptar. */
  const [borrador, setBorrador] = useState<RateRuleValues | null>(null);
  const [intentoModal, setIntentoModal] = useState(false);
  const esNueva = borrador !== null && !form.rules.some((r) => r.key === borrador.key);
  const conBorrador = (b: RateRuleValues) =>
    esNueva ? [...form.rules, b] : form.rules.map((r) => (r.key === b.key ? b : r));
  const errorModal = borrador
    ? (ratesErrors({ ...form, rules: conBorrador(borrador) }, grupos).rules[borrador.key] ?? null)
    : null;
  const abrir = (regla: RateRuleValues) => {
    setIntentoModal(false);
    setBorrador(regla);
  };
  const aceptar = () => {
    setIntentoModal(true);
    if (!borrador || errorModal) return;
    setForm({ ...form, rules: conBorrador(borrador) });
    setBorrador(null);
  };

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (!organizationId) return;
    if (hayErrores) {
      setSaveError('Completa las tarifas y montos mínimos con valores positivos.');
      return;
    }
    try {
      await save({ id: organizationId, data: toRatesRequest(form) }).unwrap();
      discardDraft();
      toast.success('Tarifas de envío guardadas.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar las tarifas.'));
    }
  };

  return (
    <LogisticsBlockFrame
      block='rates'
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar tarifas'
      onSubmit={guardar}
    >
      <div className='alert alert-info'>
        Las tarifas son fijas por destino y no dependen del peso ni de las dimensiones del envío.
      </div>

      <LogisticsSection
        title='Tarifa general'
        description='Aplica a todos los destinos de tu cobertura que no tengan una tarifa específica.'
      >
        <div className='logistics-rule'>
          <div className='form-grid'>
            <RateFields
              id='tarifa-general'
              value={form.general}
              onChange={(general) => setForm({ ...form, general })}
            />
          </div>
          {intento && errores.general && (
            <small className='text-danger d-block mt-2'>{errores.general}</small>
          )}
        </div>
      </LogisticsSection>

      <LogisticsSection
        title='Tarifas específicas por destino'
        description='Agrega ciudades o grupos con una tarifa diferente.'
        action={
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => abrir(emptyRateRule())}
          >
            <Plus size={15} /> Agregar tarifa
          </button>
        }
      >
        <RuleTable
          rules={form.rules}
          groups={grupos}
          columns={COLUMNAS}
          errors={intento ? errores.rules : {}}
          editLabel='Editar tarifa'
          removeLabel='Eliminar tarifa'
          emptyText='No hay tarifas específicas.'
          footer='Los demás destinos cubiertos utilizan la tarifa general.'
          onEdit={abrir}
          onRemove={(key) => setForm({ ...form, rules: form.rules.filter((r) => r.key !== key) })}
        />
      </LogisticsSection>

      <RuleModal
        idPrefix='tarifa-modal'
        title={esNueva ? 'Agregar tarifa' : 'Editar tarifa'}
        rule={borrador}
        groups={grupos}
        error={intentoModal ? errorModal : null}
        onChange={setBorrador}
        onAccept={aceptar}
        onClose={() => setBorrador(null)}
        renderFields={(rule, update) => (
          <RateFields id='tarifa-modal' value={rule} onChange={(values) => update(values)} />
        )}
      />
    </LogisticsBlockFrame>
  );
};

export default ShippingRatesScreen;
