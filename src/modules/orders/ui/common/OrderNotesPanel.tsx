'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle, ChevronRight, Eye, FileText, Package, Shield, UploadCloud, X } from 'react-feather';
import { toast } from 'react-toastify';

import { extractErrorMessage } from '@/shared/lib/apiError';
import { formatDateTime } from '@/shared/lib/dates';
import { Panel } from '@/shared/ui';

import { useAddOrderNoteMutation } from '../../api/ordersApi';
import { FILE_ACCEPT, useOrderFiles } from '../../hooks/useOrderFiles';
import {
  ORDER_NOTE_CATEGORY_LABEL,
  ORDER_NOTE_KINDS,
  orderNoteKind,
  type OrderNoteKind,
} from '../../lib/orderStatus';
import type { Order, OrderNote, OrderNoteCategory } from '../../model/order.types';
import type { OrderSide } from './OrdersListScreen';

/* Las novedades del pedido: lo que pasa con el despues de la venta y no es
   un cambio de estado —una devolucion, una nota credito, un evento de
   farmacovigilancia—. Sin esto quedaba en un correo o en la memoria de
   alguien, y no se podia medir.

   Se reportan por dos puertas, lo comercial y lo de calidad o seguridad, y
   cada novedad lleva su categoria: con ella se mide el desempeño de cada
   proveedor y se ven los productos con problemas que se repiten.

   Las escriben el comprador y el proveedor, cada uno las suyas: ninguno ve
   las del otro, porque no se conocen. El equipo de Suminia las lee todas,
   marcadas por lado, y no escribe: es el que recibe. Se agregan y no se
   editan, como el historial: cada una lleva quien la escribio y cuando, y
   la mas reciente va arriba. */
const DESCRIPCION: Record<OrderSide, string> = {
  buyer:
    'Reporta inconvenientes relacionados con tu pedido o situaciones asociadas a la calidad y seguridad de los productos.',
  supplier:
    'Reporta inconvenientes relacionados con esta orden de compra o situaciones asociadas a la calidad y seguridad de los productos.',
  staff:
    'Lo que han reportado el comprador y el proveedor sobre este pedido. Cada uno ve solo lo suyo.',
};

const ICONO: Record<OrderNoteKind, typeof Package> = {
  commercial: Package,
  quality: Shield,
};

const EJEMPLO: Record<OrderNoteKind, string> = {
  commercial: 'Describe brevemente lo sucedido.',
  quality: 'Describe el evento: lote, lo que se observó y si hubo afectación a un paciente.',
};

/* Las evidencias de una novedad: hasta cinco, como en el backend. */
const MAX_EVIDENCIAS = 5;

const OrderNotesPanel = ({
  order,
  side,
}: {
  order: Pick<Order, 'id' | 'notes' | 'items'>;
  side: OrderSide;
}) => {
  /* Un backend anterior no manda el campo: pasa durante un despliegue, si
     el frontend llega antes. */
  const notas = order.notes ?? [];
  const [tipo, setTipo] = useState<OrderNoteKind | null>(null);

  return (
    <Panel
      title={side === 'supplier' ? 'Novedades de la orden de compra' : 'Novedades del pedido'}
      description={DESCRIPCION[side]}
    >
      {side !== 'staff' &&
        (tipo ? (
          <NoteForm order={order} side={side} kind={tipo} onClose={() => setTipo(null)} />
        ) : (
          <ul className='order-report-options'>
            {(Object.keys(ORDER_NOTE_KINDS) as OrderNoteKind[]).map((clave) => {
              const Icono = ICONO[clave];
              return (
                <li key={clave}>
                  <button
                    type='button'
                    className={`order-report-option is-${clave}`}
                    onClick={() => setTipo(clave)}
                  >
                    <span className='order-report-option-icon'>
                      <Icono size={18} />
                    </span>
                    <span className='order-report-option-text'>
                      <strong>{ORDER_NOTE_KINDS[clave].title}</strong>
                      <small className='font-light'>{ORDER_NOTE_KINDS[clave].description}</small>
                    </span>
                    <ChevronRight size={18} className='order-report-option-go' />
                  </button>
                </li>
              );
            })}
          </ul>
        ))}

      {notas.length > 0 ? (
        <ol className='order-history order-notes'>
          {[...notas].reverse().map((nota) => (
            <NoteEntry key={nota.id} orderId={order.id} note={nota} side={side} />
          ))}
        </ol>
      ) : (
        <p className='order-notes-empty font-light'>
          No hay novedades registradas para este pedido.
        </p>
      )}
    </Panel>
  );
};

/* Una novedad registrada: el tipo, el producto si es de uno, lo que se
   describio y las evidencias, que se abren como cualquier documento. */
const NoteEntry = ({
  orderId,
  note,
  side,
}: {
  orderId: string;
  note: OrderNote;
  side: OrderSide;
}) => {
  const files = useOrderFiles(orderId);
  const categoria = note.category ?? 'OTHER';
  const evidencias = note.attachments ?? [];
  return (
    <li>
      <span className='order-history-dot' />
      <div>
        <span className={`order-note-category is-${orderNoteKind(categoria)}`}>
          {ORDER_NOTE_CATEGORY_LABEL[categoria]}
        </span>
        {note.item && (
          <span className='order-note-product'>
            {note.item.productName} · {note.item.presentationName}
            {note.quantity !== null &&
              ` · ${note.quantity} ${note.quantity === 1 ? 'unidad afectada' : 'unidades afectadas'}`}
          </span>
        )}
        <p className='mb-0'>{note.body}</p>
        <small className='font-light'>
          {formatDateTime(note.createdAt)} · {note.authorName}
          {/* Al equipo se le dice de que lado viene cada una. */}
          {side === 'staff' && (note.authorSide === 'supplier' ? ' (proveedor)' : ' (comprador)')}
        </small>
        {evidencias.length > 0 && (
          <div className='document-slots order-note-evidence'>
            {evidencias.map((archivo, indice) => (
              <div key={archivo.storageKey} className='document-slot is-filled'>
                <span className='document-slot-icon'>
                  <CheckCircle size={20} />
                </span>
                <div className='document-slot-text'>
                  <strong>Evidencia {indice + 1}</strong>
                  <small className='font-light'>{archivo.filename ?? 'Documento adjunto'}</small>
                </div>
                <button
                  type='button'
                  className='btn btn-outline-secondary btn-sm btn-with-icon'
                  disabled={files.opening === archivo.storageKey}
                  onClick={() => files.open(archivo.storageKey)}
                >
                  <Eye size={14} /> Ver
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </li>
  );
};

/* El formulario de una novedad: el tipo dentro de la puerta elegida, el
   producto y la cantidad afectada si es de uno, la descripcion y las
   evidencias. Reemplaza a las dos opciones mientras esta abierto. Los
   archivos se suben al enviar, no al elegirlos: un reporte que se cancela no
   deja archivos huerfanos. */
const NoteForm = ({
  order,
  side,
  kind,
  onClose,
}: {
  order: Pick<Order, 'id' | 'items'>;
  side: 'buyer' | 'supplier';
  kind: OrderNoteKind;
  onClose: () => void;
}) => {
  const { formTitle, categories } = ORDER_NOTE_KINDS[kind];
  const files = useOrderFiles(order.id);
  const inputRef = useRef<HTMLInputElement>(null);
  const [categoria, setCategoria] = useState<OrderNoteCategory | ''>('');
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [texto, setTexto] = useState('');
  const [evidencias, setEvidencias] = useState<File[]>([]);
  const [agregar, { isLoading }] = useAddOrderNoteMutation();

  const producto = order.items.find((item) => item.id === productoId) ?? null;
  const unidades = Number(cantidad);
  const cantidadValida =
    cantidad === '' ||
    (Number.isInteger(unidades) && unidades >= 1 && (!producto || unidades <= producto.quantity));
  const ocupado = isLoading || files.uploading;
  const completo = categoria !== '' && texto.trim() !== '' && cantidadValida;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!categoria || !completo) return;
    try {
      const subidas = [];
      for (const archivo of evidencias) {
        subidas.push(await files.upload(side === 'buyer' ? 'buyer_note' : 'supplier_note', archivo));
      }
      await agregar({
        id: order.id,
        category: categoria,
        body: texto.trim(),
        orderItemId: producto?.id ?? null,
        quantity: producto && cantidad !== '' ? unidades : null,
        attachments: subidas,
      }).unwrap();
      toast.success('Novedad registrada');
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : extractErrorMessage(err, 'No se pudo registrar la novedad.'),
      );
    }
  };

  const agregarEvidencias = (event: ChangeEvent<HTMLInputElement>) => {
    const nuevas = Array.from(event.target.files ?? []);
    event.target.value = '';
    const total = [...evidencias, ...nuevas];
    if (total.length > MAX_EVIDENCIAS) {
      toast.error(`Puedes adjuntar como máximo ${MAX_EVIDENCIAS} evidencias.`);
    }
    setEvidencias(total.slice(0, MAX_EVIDENCIAS));
  };

  return (
    <form className='order-note-form' onSubmit={handleSubmit} noValidate>
      <div className='order-note-form-head'>
        <h3 className='order-subhead'>{formTitle}</h3>
        <button type='button' className='btn btn-outline-secondary btn-sm' onClick={onClose}>
          Cancelar
        </button>
      </div>

      <fieldset className='form-question'>
        <legend className='form-label'>Tipo de novedad</legend>
        {categories.map((valor) => (
          <div className='form-check' key={valor}>
            <input
              id={`novedad-tipo-${valor}`}
              type='radio'
              name='novedad-tipo'
              className='form-check-input'
              checked={categoria === valor}
              onChange={() => setCategoria(valor)}
            />
            <label className='form-check-label' htmlFor={`novedad-tipo-${valor}`}>
              {ORDER_NOTE_CATEGORY_LABEL[valor]}
            </label>
          </div>
        ))}
      </fieldset>

      <div className='order-payment-fields mt-3'>
        <div>
          <label className='form-label' htmlFor='novedad-producto'>
            Producto relacionado
          </label>
          <select
            id='novedad-producto'
            className='form-control'
            value={productoId}
            onChange={(event) => {
              setProductoId(event.target.value);
              if (!event.target.value) setCantidad('');
            }}
          >
            <option value=''>Todo el pedido</option>
            {order.items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.productName} · {item.presentationName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className='form-label' htmlFor='novedad-cantidad'>
            Cantidad afectada (en unidades de venta)
          </label>
          <input
            id='novedad-cantidad'
            type='number'
            inputMode='numeric'
            className={`form-control${cantidadValida ? '' : ' is-invalid'}`}
            min={1}
            max={producto?.quantity}
            step={1}
            placeholder={producto ? `Entre 1 y ${producto.quantity}` : 'Selecciona primero el producto'}
            disabled={!producto}
            value={cantidad}
            onChange={(event) => setCantidad(event.target.value)}
          />
          {!cantidadValida && producto && (
            <div className='invalid-feedback d-block'>
              {producto.quantity === 1
                ? 'Este producto se pidió en 1 unidad: la cantidad afectada es 1.'
                : `La cantidad afectada debe estar entre 1 y ${producto.quantity}.`}
            </div>
          )}
        </div>
        <div>
          <label className='form-label' htmlFor='novedad-detalle'>
            Descripción de la novedad
          </label>
          <textarea
            id='novedad-detalle'
            className='form-control'
            rows={3}
            maxLength={1000}
            placeholder={EJEMPLO[kind]}
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
          />
        </div>
      </div>

      <button
        type='button'
        className='order-evidence-drop'
        disabled={evidencias.length >= MAX_EVIDENCIAS}
        onClick={() => inputRef.current?.click()}
      >
        <UploadCloud size={22} />
        <strong>Adjuntar evidencias</strong>
        <small className='font-light'>
          Fotografías o documentos PDF, hasta {MAX_EVIDENCIAS} archivos.
        </small>
      </button>
      <input
        ref={inputRef}
        type='file'
        accept={FILE_ACCEPT}
        multiple
        className='d-none'
        onChange={agregarEvidencias}
      />

      {evidencias.length > 0 && (
        <div className='document-slots order-note-evidence'>
          {evidencias.map((archivo, indice) => (
            <div key={`${archivo.name}-${indice}`} className='document-slot is-filled'>
              <span className='document-slot-icon'>
                <FileText size={20} />
              </span>
              <div className='document-slot-text'>
                <strong>Evidencia {indice + 1}</strong>
                <small className='font-light'>{archivo.name}</small>
              </div>
              <button
                type='button'
                className='btn btn-outline-secondary btn-sm btn-with-icon'
                onClick={() => setEvidencias(evidencias.filter((_, otro) => otro !== indice))}
              >
                <X size={14} /> Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      <button type='submit' className='btn btn-primary btn-full mt-3' disabled={ocupado || !completo}>
        {ocupado ? 'Enviando...' : 'Enviar reporte'}
      </button>
    </form>
  );
};

export default OrderNotesPanel;
