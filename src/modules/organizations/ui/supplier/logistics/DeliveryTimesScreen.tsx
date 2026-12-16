'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveDeliveryTimesMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  LOGISTICS_PATH,
  deliveryTimesErrors,
  emptyDaysRule,
  toDeliveryTimesForm,
  toDeliveryTimesRequest,
} from '../../../lib/logistics';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { DaysFields } from './RuleFields';
import RuleList from './RuleList';

export const DeliveryTimesScreen = () => {
  const router = useRouter();
  const { organizationId, organization, logistics, canEdit, isLoading, isError, error } =
    useSupplierLogistics();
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

  /* Una regla nueva arranca como en el prototipo: Ciudades principales, de
     1 a 2 dias habiles. */
  const nuevaRegla = () => {
    const principales = grupos.find((g) => g.name === 'Ciudades principales');
    const regla = emptyDaysRule();
    return principales
      ? { ...regla, scope: { department: null, city: null, groupId: principales.id } }
      : regla;
  };

  const guardar = async () => {
    setIntento(true);
    setSaveError(null);
    if (!organizationId) return;
    if (hayErrores) {
      setSaveError('Verifica que los intervalos sean válidos.');
      return;
    }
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
      organizationId={organizationId}
      logistics={logistics}
      hasWarehouses={Boolean(organization?.warehouses?.length)}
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
        Los tiempos de entrega son independientes de las tarifas. Una tarifa general puede
        aplicar a destinos con plazos diferentes.
      </div>

      <LogisticsSection
        title='Tiempo general de entrega'
        description='Aplica a los destinos cubiertos sin un plazo específico.'
      >
        <div className='logistics-rule'>
          <div className='form-grid'>
            <DaysFields
              id='plazo-general'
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
        title='Tiempos específicos por destino'
        description='Utiliza ciudades principales, secundarias, terciarias o tus propios grupos.'
        action={
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => setForm({ ...form, rules: [...form.rules, nuevaRegla()] })}
          >
            <Plus size={15} /> Agregar tiempo
          </button>
        }
      >
        <RuleList
          idPrefix='plazo'
          rules={form.rules}
          groups={grupos}
          errors={intento ? errores.rules : {}}
          removeLabel='Eliminar tiempo'
          emptyText='No hay tiempos específicos.'
          onChange={(rules) => setForm({ ...form, rules })}
          renderFields={(rule, update) => (
            <DaysFields id={`plazo-${rule.key}`} value={rule} onChange={(values) => update(values)} />
          )}
        />
      </LogisticsSection>
    </LogisticsBlockFrame>
  );
};

export default DeliveryTimesScreen;
