'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { Panel } from '@/shared/ui';

import { useSaveShippingRatesMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  emptyRateRule,
  ratesErrors,
  toRatesForm,
  toRatesRequest,
} from '../../../lib/logistics';
import LogisticsBlockFrame from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { RateFields } from './RuleFields';
import RuleList from './RuleList';

export const ShippingRatesScreen = () => {
  const router = useRouter();
  const { organizationId, logistics, canEdit, isLoading, isError, error } = useSupplierLogistics();
  const { form, setForm, dirty, discardDraft } = useLogisticsForm('rates', logistics, toRatesForm);
  const { drafts } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveShippingRatesMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  /* Los grupos de Cobertura, con lo que se este editando alli. */
  const grupos = drafts.coverage?.groups ?? logistics?.groups ?? [];
  const errores = ratesErrors(form, grupos);
  const hayErrores = Boolean(errores.general) || Object.keys(errores.rules).length > 0;
  const gruposSinGuardar = Boolean(drafts.coverage);

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (hayErrores || !organizationId) return;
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
        Define tarifas fijas por destino. Para envíos estándar, no calcularemos el costo según
        peso o dimensiones. Establece valores representativos de los envíos que ofrecerás a
        Suminia.
      </div>

      <Panel
        title='Tarifa general'
        description='Se aplica a todos los destinos cubiertos que no tengan una tarifa específica.'
      >
        <div className='form-grid'>
          <RateFields
            id='tarifa-general'
            value={form.general}
            onChange={(general) => setForm({ ...form, general })}
          />
          {intento && errores.general && (
            <small className='text-danger form-grid-full'>{errores.general}</small>
          )}
        </div>
      </Panel>

      <Panel
        title='Tarifas específicas'
        description='Tarifas distintas a la general para un municipio, un departamento o un grupo de destinos.'
      >
        {gruposSinGuardar && (
          <div className='alert alert-secondary'>
            Tienes cambios sin guardar en los grupos de Cobertura de distribución. Guárdalos
            antes que estas tarifas si las reglas usan grupos nuevos.
          </div>
        )}
        <RuleList
          idPrefix='tarifa'
          rules={form.rules}
          groups={grupos}
          errors={intento ? errores.rules : {}}
          addLabel='Agregar tarifa'
          emptyText='Sin tarifas específicas: todos los destinos usan la tarifa general.'
          onChange={(rules) => setForm({ ...form, rules })}
          onAdd={() => setForm({ ...form, rules: [...form.rules, emptyRateRule()] })}
          renderFields={(rule, update) => (
            <RateFields
              id={`tarifa-${rule.key}`}
              value={rule}
              onChange={(values) => update(values)}
            />
          )}
        />
      </Panel>
    </LogisticsBlockFrame>
  );
};

export default ShippingRatesScreen;
