'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { Panel } from '@/shared/ui';

import { useSaveDeliveryTimesMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  blockPath,
  deliveryTimesErrors,
  emptyDaysRule,
  toDeliveryTimesForm,
  toDeliveryTimesRequest,
} from '../../../lib/logistics';
import LogisticsBlockFrame from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { DaysFields } from './RuleFields';
import RuleList from './RuleList';

export const DeliveryTimesScreen = () => {
  const router = useRouter();
  const { organizationId, logistics, canEdit, isLoading, isError, error } = useSupplierLogistics();
  const { form, setForm, dirty, discardDraft } = useLogisticsForm(
    'deliveryTimes',
    logistics,
    toDeliveryTimesForm,
  );
  const { drafts } = useLogisticsDrafts();
  const [save, { isLoading: saving }] = useSaveDeliveryTimesMutation();
  const [intento, setIntento] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const grupos = drafts.coverage?.groups ?? logistics?.groups ?? [];
  const errores = deliveryTimesErrors(form, grupos);
  const hayErrores = Boolean(errores.general) || Object.keys(errores.rules).length > 0;

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (hayErrores || !organizationId) return;
    try {
      await save({ id: organizationId, data: toDeliveryTimesRequest(form) }).unwrap();
      discardDraft();
      toast.success('Tiempos de entrega guardados.');
      router.push(LOGISTICS_PATH);
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'No fue posible guardar los tiempos de entrega.'));
    }
  };

  return (
    <LogisticsBlockFrame
      block='deliveryTimes'
      loading={isLoading}
      loadError={isError ? extractErrorMessage(error, 'No fue posible cargar las condiciones.') : null}
      canEdit={canEdit}
      dirty={dirty}
      saving={saving}
      saveError={saveError}
      saveLabel='Guardar tiempos'
      onSubmit={guardar}
    >
      <div className='alert alert-info'>
        Los tiempos se cuentan en días hábiles a partir del día en que procesas el pedido, y son
        independientes de las tarifas de envío. La entrega el mismo día se configura en{' '}
        <Link href={blockPath('schedule')}>Horarios y días de distribución</Link>.
      </div>

      <Panel
        title='Tiempo de entrega general'
        description='Se aplica a todos los destinos cubiertos que no tengan un tiempo específico.'
      >
        <div className='form-grid'>
          <DaysFields
            id='plazo-general'
            value={form.general}
            onChange={(general) => setForm({ ...form, general })}
          />
          {intento && errores.general && (
            <small className='text-danger form-grid-full'>{errores.general}</small>
          )}
        </div>
      </Panel>

      <Panel
        title='Excepciones por destino'
        description='Tiempos distintos al general para un municipio, un departamento o un grupo de destinos.'
      >
        <RuleList
          idPrefix='plazo'
          rules={form.rules}
          groups={grupos}
          errors={intento ? errores.rules : {}}
          addLabel='Agregar excepción'
          emptyText='Sin excepciones: todos los destinos usan el tiempo general.'
          onChange={(rules) => setForm({ ...form, rules })}
          onAdd={() => setForm({ ...form, rules: [...form.rules, emptyDaysRule()] })}
          renderFields={(rule, update) => (
            <DaysFields
              id={`plazo-${rule.key}`}
              value={rule}
              onChange={(values) => update(values)}
            />
          )}
        />
      </Panel>
    </LogisticsBlockFrame>
  );
};

export default DeliveryTimesScreen;
