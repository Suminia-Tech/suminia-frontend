'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';

import { useSaveDeliveryTimesMutation } from '../../../api/logisticsApi';
import { useLogisticsForm, useSupplierLogistics } from '../../../hooks/useLogisticsForm';
import {
  DAYS_OPTIONS,
  LOGISTICS_PATH,
  daysError,
  deliveryTimesErrors,
  describeDays,
  emptyDaysRule,
  toDeliveryTimesForm,
  toDeliveryTimesRequest,
  type DaysRuleValues,
} from '../../../lib/logistics';
import LogisticsBlockFrame, { LogisticsSection } from './LogisticsBlockFrame';
import { useLogisticsDrafts } from './LogisticsDraftsProvider';
import { DaysFields } from './RuleFields';
import RuleModal from './RuleModal';
import RuleTable, { type RuleColumn } from './RuleTable';

const COLUMNAS: RuleColumn<DaysRuleValues>[] = [
  {
    header: 'Modalidad',
    render: (r) => (
      <span className='font-light'>
        {DAYS_OPTIONS.find((o) => o.value === r.kind)?.label ?? '—'}
      </span>
    ),
  },
  {
    header: 'Plazo estimado',
    className: 'num',
    render: (r) =>
      r.kind === 'SAME_DAY' ? (
        <span className='status-pill status-success'>Mismo día</span>
      ) : r.kind === 'NEXT_DAY' ? (
        <strong>1 día hábil</strong>
      ) : daysError(r) ? (
        '—'
      ) : (
        <strong>{describeDays(Number(r.daysMin), Number(r.daysMax))}</strong>
      ),
  },
];

export const DeliveryTimesScreen = () => {
  const router = useRouter();
  const { organizationId, logistics, canEdit, isLoading, isError, error } =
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

  /* La regla que se agrega o edita en el modal; nueva si su key no esta en
     la lista. El error se muestra despues del primer intento de aceptar. */
  const [borrador, setBorrador] = useState<DaysRuleValues | null>(null);
  const [intentoModal, setIntentoModal] = useState(false);
  const esNueva = borrador !== null && !form.rules.some((r) => r.key === borrador.key);
  const conBorrador = (b: DaysRuleValues) =>
    esNueva ? [...form.rules, b] : form.rules.map((r) => (r.key === b.key ? b : r));
  const errorModal = borrador
    ? (deliveryTimesErrors({ ...form, rules: conBorrador(borrador) }, grupos).rules[borrador.key] ??
      null)
    : null;
  const abrir = (regla: DaysRuleValues) => {
    setIntentoModal(false);
    setBorrador(regla);
  };
  const aceptar = () => {
    setIntentoModal(true);
    if (!borrador || errorModal) return;
    setForm({ ...form, rules: conBorrador(borrador) });
    setBorrador(null);
  };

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
        description='Agrega ciudades o grupos con un tiempo de entrega diferente.'
        action={
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm btn-with-icon'
            onClick={() => abrir(nuevaRegla())}
          >
            <Plus size={15} /> Agregar tiempo
          </button>
        }
      >
        <RuleTable
          rules={form.rules}
          groups={grupos}
          columns={COLUMNAS}
          errors={intento ? errores.rules : {}}
          editLabel='Editar tiempo'
          removeLabel='Eliminar tiempo'
          emptyText='No hay tiempos específicos.'
          footer='Los demás destinos cubiertos utilizan el tiempo general de entrega.'
          onEdit={abrir}
          onRemove={(key) => setForm({ ...form, rules: form.rules.filter((r) => r.key !== key) })}
        />
      </LogisticsSection>

      <RuleModal
        idPrefix='plazo-modal'
        title={esNueva ? 'Agregar tiempo de entrega' : 'Editar tiempo de entrega'}
        rule={borrador}
        groups={grupos}
        error={intentoModal ? errorModal : null}
        onChange={setBorrador}
        onAccept={aceptar}
        onClose={() => setBorrador(null)}
        renderFields={(rule, update) => (
          <DaysFields id='plazo-modal' value={rule} onChange={(values) => update(values)} />
        )}
      />
    </LogisticsBlockFrame>
  );
};

export default DeliveryTimesScreen;
