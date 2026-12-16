'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveShippingRatesMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  emptyRateRule,
  ratesErrors,
  toRatesForm,
  toRatesRequest,
} from '../../../lib/logistics';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { RateFields } from './RuleFields';
import RuleList from './RuleList';

export const ShippingRatesScreen = () => {
  const router = useRouter();
  const { organizationId, organization, logistics, canEdit, isLoading, isError, error } =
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
      organizationId={organizationId}
      logistics={logistics}
      hasWarehouses={Boolean(organization?.warehouses?.length)}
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
        Define tarifas fijas por destino. Para los envíos estándar no se calculará el costo según
        el peso o las dimensiones. El monto mínimo se calcula sobre los productos de la orden de
        compra al proveedor, sin IVA.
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
            onClick={() => setForm({ ...form, rules: [...form.rules, emptyRateRule()] })}
          >
            <Plus size={15} /> Agregar tarifa
          </button>
        }
      >
        <RuleList
          idPrefix='tarifa'
          rules={form.rules}
          groups={grupos}
          errors={intento ? errores.rules : {}}
          removeLabel='Eliminar tarifa'
          emptyText='No hay tarifas específicas.'
          onChange={(rules) => setForm({ ...form, rules })}
          renderFields={(rule, update) => (
            <RateFields id={`tarifa-${rule.key}`} value={rule} onChange={(values) => update(values)} />
          )}
        />
      </LogisticsSection>
    </LogisticsBlockFrame>
  );
};

export default ShippingRatesScreen;
