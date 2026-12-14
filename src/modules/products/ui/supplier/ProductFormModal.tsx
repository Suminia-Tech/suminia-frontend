'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle,
  Clipboard,
  Droplet,
  Eye,
  Grid,
  Package,
  Plus,
  PlusSquare,
  Shield,
  Tag,
  X,
} from 'react-feather';
import type { Icon } from 'react-feather';
import { Col, Modal, ModalBody, ModalFooter, ModalHeader, Row } from 'reactstrap';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import { FormSteps, MoneyInput, Panel, SelectWithCustom } from '@/shared/ui';

import {
  useCreateProductMutation,
  useGetCatalogMedicineQuery,
  useGetCategoriesQuery,
  useUpdateProductMutation,
} from '../../api/productsApi';
import {
  fromAttributePairs,
  toAttributePairs,
  type AttributePair,
} from '../../lib/attributes';
import {
  cantidadConUnidad,
  composePresentationName,
  precioPor,
  precioUnitario,
} from '../../lib/presentationName';
import { PRODUCT_TYPE_HELP, PRODUCT_TYPE_OPTIONS } from '../../lib/productTypes';
import { TAX_OPTIONS, defaultTaxCategory, taxLabel } from '../../lib/tax';
import { formatPrice } from '../../lib/productLabels';
import { CONTENT_UNITS, PACKAGING_SUGGESTIONS } from '@/shared/lib/units';
import type {
  CatalogMedicine,
  CatalogMedicineSearchResult,
  Product,
  ProductType,
  TaxCategory,
} from '../../model/product.types';
import CatalogMedicinePicker from './CatalogMedicinePicker';
import ProductPreview, { type ProductPreviewData } from './ProductPreview';

/* Alta y edicion de un producto. La empresa no se pide: el backend la toma de
   la sesion de quien crea, de modo que no hay forma de publicar en el catalogo
   de otro proveedor.

   Al crear se pide ademas la primera presentacion, porque un producto sin
   presentaciones no tiene precio ni inventario y el backend lo rechaza con 422.
   Las demas se agregan despues, ya sobre el producto creado.

   El estado no se elige aqui. Todo producto nace en borrador y se publica
   enviandolo a revision desde la lista: lo aprueba direccion tecnica, no el
   proveedor.

   Se llena por pasos y no en una sola pagina: con todos los campos a la vista
   la ventana ocupaba la pantalla entera, no se distinguia lo descriptivo de
   lo comercial y el proveedor no sabia cuanto le faltaba. Cada paso valida lo
   suyo antes de dejar avanzar, y el ultimo es la vista previa, de modo que
   nadie guarda sin haber visto como queda.

   Sigue la estructura de los modales del panel de cuenta: cabecera vacia
   (el tema saca el boton de cierre fuera del marco), contenido en el cuerpo y
   acciones en el pie. */

type StepId = 'general' | 'oferta' | 'tecnica' | 'vista';

const STEPS: { id: StepId; label: string; title: string; description: string; icon: Icon }[] = [
  {
    id: 'general',
    label: 'Información general',
    title: 'Información general del producto',
    description: 'Registra los datos que permiten identificar tu producto en el catálogo.',
    icon: Box,
  },
  {
    id: 'oferta',
    label: 'Oferta comercial',
    title: 'Oferta comercial',
    description:
      'Define la unidad de venta, su contenido, tu precio a Suminia y el inventario disponible.',
    icon: Tag,
  },
  {
    id: 'tecnica',
    label: 'Información técnica',
    title: 'Información técnica',
    description: 'Registra el registro sanitario y las características técnicas del producto.',
    icon: Clipboard,
  },
  {
    id: 'vista',
    label: 'Vista previa',
    title: 'Vista previa',
    description: 'Revisa cómo verá el comprador tu producto antes de guardarlo.',
    icon: Eye,
  },
];

/* A que paso pertenece cada campo: con esto un error, propio o devuelto por
   el backend, lleva al paso donde se corrige. */
const FIELD_STEP: Record<string, StepId> = {
  categoryId: 'general',
  productType: 'general',
  needsTemperature: 'general',
  name: 'general',
  brand: 'general',
  reference: 'general',
  manufacturer: 'general',
  description: 'general',
  catalogMedicineId: 'general',
  catalogPresentationId: 'oferta',
  variant: 'oferta',
  packaging: 'oferta',
  contentQuantity: 'oferta',
  contentUnit: 'oferta',
  price: 'oferta',
  stock: 'oferta',
  sku: 'oferta',
  taxCategory: 'oferta',
  sanitaryRegistration: 'tecnica',
  attributes: 'tecnica',
};

/* El icono de cada grupo regulatorio en la tarjeta de su categoria. Va por
   tipo y no por categoria: una categoria nueva lo hereda sin tocar esto. */
const TYPE_ICON: Record<ProductType, Icon> = {
  MEDICAL_DEVICE: Activity,
  MEDICINE: PlusSquare,
  IN_VITRO_DIAGNOSTIC: Droplet,
  HOSPITAL_SUPPLY: Package,
  DISINFECTANT: Shield,
};

/* El mobiliario es dispositivo medico como los equipos, y con el icono del
   tipo las dos tarjetas salian iguales. */
const CATEGORY_ICON: Record<string, Icon> = {
  mobiliario: Grid,
};

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Si viene, el modal edita ese producto; si no, crea uno nuevo. */
  product?: Product | null;
}

/* El padre monta este modal con key={product?.id ?? 'nuevo'}. Hace falta
   porque el estado del formulario se calcula una sola vez, al montar: sin la
   key, abrir "editar" sobre otro producto reutilizaria el componente y
   dejaria los campos del anterior. */

const FORM_ID = 'product-form';

const INITIAL = {
  name: '',
  categoryId: '',
  /* El tipo sanitario. Vacio hasta elegir categoria, que propone uno. */
  productType: '' as ProductType | '',
  brand: '',
  manufacturer: '',
  reference: '',
  sanitaryRegistration: '',
  description: '',
  variant: '',
  packaging: '',
  price: '',
  stock: '',
  sku: '',
  contentQuantity: '',
  contentUnit: '',
  taxCategory: 'IVA_19' as TaxCategory,
  /* La presentacion del maestro que ofrece el primer formato. Solo aplica a un
     medicamento: de ahi sale su CUM. */
  catalogPresentationId: '',
};

type FormState = typeof INITIAL;

const toFormState = (product?: Product | null): FormState => {
  if (!product) return INITIAL;

  return {
    ...INITIAL,
    name: product.name,
    categoryId: product.categoryId,
    productType: product.type,
    brand: product.brand ?? '',
    manufacturer: product.manufacturer ?? '',
    reference: product.reference ?? '',
    sanitaryRegistration: product.sanitaryRegistration ?? '',
    description: product.description ?? '',
    taxCategory: product.taxCategory,
  };
};

const ProductFormModal = ({ isOpen, onClose, product }: ProductFormModalProps) => {
  const isEditing = Boolean(product);
  const { data: categoriesData } = useGetCategoriesQuery();
  const categories = categoriesData?.data ?? [];

  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const isSaving = isCreating || isUpdating;

  const [form, setForm] = useState<FormState>(() => toFormState(product));
  /* La categoria es comercial —como navega el comprador— y el tipo es
     sanitario —lo que exige el INVIMA—. No coinciden: "Insumos y dispositivos
     medicos" reune las dos cosas. La categoria propone un tipo y el proveedor
     lo puede cambiar. */
  const type: ProductType | null = form.productType || null;
  const isMedicine = type === 'MEDICINE';
  /* Los atributos van aparte del resto del formulario: son una lista que crece,
     no un campo. Aqui solo quedan los libres —material, esterilidad—: lo
     regulatorio de un medicamento ya no se escribe, se lee del maestro. */
  const [attributes, setAttributes] = useState<AttributePair[]>(() =>
    toAttributePairs(product?.attributes),
  );

  /* El medicamento elegido del maestro. Al editar viene con el producto; al
     crear lo pone el buscador. */
  const [catalogMedicine, setCatalogMedicine] = useState<CatalogMedicine | null>(
    () => product?.catalogMedicine ?? null,
  );

  /* Sus presentaciones, para poder elegir la que se vende en el primer formato.
     Se piden solo al crear: al editar, los formatos se gestionan en su propio
     modal. */
  const { data: catalogDetail } = useGetCatalogMedicineQuery(
    catalogMedicine?.id ?? '',
    { skip: !catalogMedicine || isEditing },
  );
  const catalogPresentations = catalogDetail?.data.presentations ?? [];
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  /* Si necesita frio o temperatura controlada. Suminia todavia no los vende,
     de modo que un si no se guarda: frena el alta. Por eso no viaja al
     backend ni se pregunta al editar —todo producto existente ya dijo que
     no—. Vacia es "no ha respondido". */
  const [needsTemperature, setNeedsTemperature] = useState<'' | 'yes' | 'no'>('');
  const blockedByTemperature = !isEditing && needsTemperature === 'yes';
  const [generalError, setGeneralError] = useState<string | null>(null);

  const setField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setGeneralError(null);
  };

  const handleChange =
    (field: keyof FormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
      setGeneralError(null);
    };

  /* Cambiar el tipo arrastra dos cosas: el enlace al maestro deja de tener
     sentido fuera de un medicamento, y el impuesto que se propone es otro. Se
     ajustan aqui para que el formulario no quede en un estado que el backend
     va a rechazar. */
  const handleTypeChange = (next: ProductType) => {
    setForm((current) => ({
      ...current,
      productType: next,
      ...(next !== type
        ? { taxCategory: defaultTaxCategory(next), catalogPresentationId: '' }
        : {}),
    }));
    if (next !== 'MEDICINE') setCatalogMedicine(null);
    setErrors((current) => ({ ...current, productType: undefined }));
    setGeneralError(null);
  };

  /* La categoria propone su tipo. Solo si el proveedor no ha elegido otro: al
     editar, el producto ya tiene el suyo y cambiar de categoria no lo toca. */
  const handleCategoryChange = (categoryId: string) => {
    const propuesto = categories.find((category) => category.id === categoryId)?.productType;
    setForm((current) => ({ ...current, categoryId }));
    if (propuesto && !type) handleTypeChange(propuesto);
    setErrors((current) => ({ ...current, categoryId: undefined }));
    setGeneralError(null);
  };

  /* El INVIMA ya declara cuantas unidades trae la presentacion, de modo que
     volver a pedirla seria pedir dos veces el mismo dato y dar por bueno que las
     dos versiones coincidan. Se rellena y se deja editable: la unidad "U" del
     dataset no siempre es la que el proveedor usa para vender. */
  const handleCatalogPresentation = (id: string) => {
    const elegida = catalogPresentations.find(
      (presentation) => presentation.id === id,
    );

    setForm((current) => ({
      ...current,
      catalogPresentationId: id,
      contentQuantity: elegida?.cantidad ? String(elegida.cantidad) : current.contentQuantity,
      contentUnit: elegida?.cantidad ? 'unidad' : current.contentUnit,
    }));
    setErrors((current) => ({ ...current, catalogPresentationId: undefined }));
  };

  const handleCatalogSelect = (medicine: CatalogMedicineSearchResult | null) => {
    setCatalogMedicine(
      medicine
        ? {
            ...medicine,
            /* El buscador devuelve lo justo para reconocerlo; el resto de la
               ficha llega con el detalle y con la respuesta del producto. */
            expediente: '',
            fechaVencimiento: null,
            viasAdministracion: [],
            descripcionAtc: null,
            activo: true,
          }
        : null,
    );
    setForm((current) => ({ ...current, catalogPresentationId: '' }));
    setErrors((current) => ({ ...current, catalogMedicineId: undefined }));
  };

  const setAttribute = (index: number, field: keyof AttributePair, value: string) => {
    setAttributes((current) =>
      current.map((pair, i) => (i === index ? { ...pair, [field]: value } : pair)),
    );
  };

  const addAttribute = () => setAttributes((current) => [...current, { key: '', value: '' }]);

  const removeAttribute = (index: number) =>
    setAttributes((current) => current.filter((_, i) => i !== index));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Ingresa el nombre del producto';
    if (!form.categoryId) next.categoryId = 'Selecciona una categoría';
    if (!form.productType) next.productType = 'Selecciona la clasificación sanitaria';
    if (!isEditing && !needsTemperature)
      next.needsTemperature = 'Responde si requiere condiciones especiales de temperatura';

    /* Un medicamento se elige del maestro: es lo que lo identifica y lo que
       pone su oferta al lado de las de otros proveedores. El backend lo rechaza
       igual; aqui se avisa antes de mandar. */
    if (isMedicine) {
      if (!catalogMedicine) {
        next.catalogMedicineId = 'Busca y elige el medicamento en el catálogo del INVIMA';
      } else if (!isEditing && !form.catalogPresentationId) {
        next.catalogPresentationId = 'Elige la presentación que vas a vender';
      }
    }

    if (!isEditing) {
      if (!form.packaging.trim()) next.packaging = 'Indica la unidad de venta';
      if (!form.price.trim()) next.price = 'Ingresa el precio';
      else if (Number.isNaN(Number(form.price)) || Number(form.price) <= 0)
        next.price = 'El precio debe ser un número mayor que cero';

      /* De la cantidad y la unidad sale el precio por unidad, que es con lo que
         el comprador decide. Un formato de una sola pieza declara 1 y "unidad". */
      if (!form.contentQuantity.trim()) next.contentQuantity = 'Ingresa la cantidad';
      else if (
        Number.isNaN(Number(form.contentQuantity)) ||
        Number(form.contentQuantity) <= 0
      )
        next.contentQuantity = 'Debe ser mayor que cero';
      if (!form.contentUnit.trim()) next.contentUnit = 'Indica la unidad';
    }

    return next;
  };

  /* Al editar no hay paso de oferta: las presentaciones se gestionan en su
     propio modal, y el IVA, que es lo unico comercial del producto, pasa a la
     informacion tecnica. */
  const steps = isEditing ? STEPS.filter((item) => item.id !== 'oferta') : STEPS;
  const [stepIndex, setStepIndex] = useState(0);
  /* Hasta donde se llego validando. Los pasos ya superados se pueden abrir
     desde la franja; los siguientes, solo continuando. Al editar el producto
     ya existe completo, de modo que se puede ir a cualquiera. */
  const [reached, setReached] = useState(isEditing ? steps.length - 1 : 0);
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  const stepOf = (field: string): StepId =>
    field === 'taxCategory' && isEditing ? 'tecnica' : (FIELD_STEP[field] ?? 'general');

  const goTo = (index: number) => {
    setStepIndex(index);
    setGeneralError(null);
  };

  const goToFirstError = (fieldErrors: Record<string, string | undefined>) => {
    const index = steps.findIndex((item) =>
      Object.keys(fieldErrors).some(
        (field) => fieldErrors[field] && stepOf(field) === item.id,
      ),
    );
    if (index >= 0) goTo(index);
  };

  const goNext = () => {
    if (blockedByTemperature) return;

    const stepErrors = Object.fromEntries(
      Object.entries(validate()).filter(([field]) => stepOf(field) === step.id),
    );
    if (Object.keys(stepErrors).length > 0) return setErrors(stepErrors);

    const next = Math.min(stepIndex + 1, steps.length - 1);
    setReached((current) => Math.max(current, next));
    goTo(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (blockedByTemperature) return;

    /* Enter en un campo envia el formulario: antes del ultimo paso equivale a
       continuar, no a guardar. */
    if (!isLastStep) return goNext();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return goToFirstError(validationErrors);
    }

    /* Los opcionales vacios se omiten en vez de mandarse como cadena vacia: el
       DTO del backend corre con forbidNonWhitelisted y prefiere ausencia. */
    const common = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      ...(form.productType && { type: form.productType }),
      brand: form.brand.trim() || undefined,
      manufacturer: form.manufacturer.trim() || undefined,
      /* null y no undefined: undefined es "no lo toques", y vaciar el campo al
         editar tiene que llegar como vaciado. */
      reference: form.reference.trim() || null,
      /* Un medicamento no lo declara: lo lee del maestro del INVIMA. */
      sanitaryRegistration: isMedicine ? null : form.sanitaryRegistration.trim() || null,
      description: form.description.trim() || undefined,
      taxCategory: form.taxCategory,
      /* null y no undefined al quitarlo: undefined significaria "no lo toques"
         y el enlace se quedaria puesto en un producto que ya no es medicamento. */
      catalogMedicineId: isMedicine ? (catalogMedicine?.id ?? null) : null,
      attributes: fromAttributePairs(attributes),
    };

    try {
      if (product) {
        await updateProduct({ id: product.id, data: common }).unwrap();
      } else {
        await createProduct({
          ...common,
          presentations: [
            {
              variant: form.variant.trim() || undefined,
              packaging: form.packaging.trim(),
              price: Number(form.price),
              stock: form.stock.trim() ? Number(form.stock) : 0,
              sku: form.sku.trim() || undefined,
              contentQuantity: Number(form.contentQuantity),
              contentUnit: form.contentUnit.trim(),
              catalogPresentationId: form.catalogPresentationId || undefined,
            },
          ],
        }).unwrap();
      }

      setForm(toFormState(product));
      setAttributes(toAttributePairs(product?.attributes));
      setErrors({});
      onClose();
    } catch (error) {
      const fieldErrors = extractFieldErrors(error);
      setErrors(fieldErrors);
      goToFirstError(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setGeneralError(
          extractErrorMessage(error, 'No se pudo guardar el producto.'),
        );
      }
    }
  };

  /* La vista previa: lo escrito hasta ahora, con la forma de la ficha que
     vera el comprador. Sin presentacion al editar: ahi se edita solo el
     producto. */
  const presentacion = isEditing
    ? ''
    : composePresentationName({
        packaging: form.packaging,
        contentQuantity: form.contentQuantity,
        contentUnit: form.contentUnit,
        variant: form.variant,
      });
  const unitario = precioUnitario(form.price, form.contentQuantity, form.contentUnit);

  const vistaPrevia: ProductPreviewData = {
    name: form.name.trim(),
    categoryName: categories.find((category) => category.id === form.categoryId)?.name ?? '',
    brand: form.brand.trim(),
    manufacturer: form.manufacturer.trim(),
    sanitaryRegistration: form.sanitaryRegistration.trim(),
    description: form.description.trim(),
    attributes,
    presentation: isEditing
      ? null
      : {
          name: presentacion,
          packaging: form.packaging,
          content: cantidadConUnidad(form.contentQuantity, form.contentUnit),
          stock: form.stock.trim(),
        },
    internal: {
      price: form.price.trim() ? formatPrice(Number(form.price)) : '',
      stock: form.stock.trim(),
      sku: form.sku.trim(),
      tax: taxLabel(form.taxCategory),
    },
  };

  /* No se deduce del tipo: los medicamentos estan excluidos, pero entre los
     insumos hay gravados al 19%, al 5% y excluidos. Sin esto no se puede
     facturar. Al crear va al lado del precio, que es con lo que se lee: el
     precio se declara sin IVA y el IVA es lo que se le suma. */
  const ivaField = (
    <>
      <label className='form-label'>IVA</label>
      <select
        className='form-control'
        value={form.taxCategory}
        onChange={handleChange('taxCategory')}
      >
        {TAX_OPTIONS.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  );

  const StepIcon = step.icon;
  const selectedCategory = categories.find((category) => category.id === form.categoryId);

  return (
    <Modal
      className='add-address-modal product-form-modal modal-sticky-footer'
      centered
      scrollable
      isOpen={isOpen}
      toggle={onClose}
    >
      {/* Vacia a proposito: el tema posiciona el boton de cierre fuera del
          marco y le da padding cero a la cabecera. */}
      <ModalHeader toggle={onClose}></ModalHeader>

      <ModalBody>
        <div className='product-form-head'>
          <h3>{isEditing ? 'Editar producto' : 'Registrar producto'}</h3>
          <p className='font-light'>
            {isEditing
              ? 'Actualiza la información con la que tu producto aparece en el catálogo.'
              : 'Incorpora nuevas referencias a tu portafolio y ofrécelas a instituciones de salud.'}
          </p>
        </div>

        {/* La franja de pasos: dice donde se esta y cuanto falta. Los pasos ya
            superados se pueden abrir; los siguientes, solo continuando, que es
            lo que valida el paso abierto. */}
        <FormSteps steps={steps} current={stepIndex} reached={reached} onSelect={goTo} />

        {/* Lo que la revision dejo dicho, donde se va a corregir. */}
        {product?.status === 'REJECTED' && product.reviewNote && (
          <div className='alert alert-danger'>
            <strong>Dirección técnica lo devolvió:</strong> {product.reviewNote}
          </div>
        )}
        {product?.status === 'ACTIVE' && (
          <div className='alert alert-warning'>
            Si modificas información técnica o sanitaria del producto, su publicación
            se suspenderá temporalmente al guardar los cambios. Volverá a estar
            disponible para compras una vez Suminia apruebe la actualización.
          </div>
        )}

        <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
          <Panel
            className='product-form-step'
            icon={<StepIcon size={18} />}
            title={step.title}
            description={step.description}
          >
            {step.id === 'general' && (
              <>
                {/* Dos clasificaciones y no una: la comercial es como lo
                    encuentra el comprador; la sanitaria, lo que exige el
                    INVIMA. Una jeringa va en "Insumos y dispositivos medicos"
                    y ante el INVIMA es un dispositivo. En tarjetas y no en una
                    lista desplegable: son pocas y se eligen de un vistazo. */}
                <fieldset className='mb-3'>
                  <legend className='form-label'>Clasificación comercial</legend>
                  <small className='font-light d-block mb-2'>
                    Visible para el comprador en el catálogo.
                  </small>
                  <div className='category-options'>
                    {categories.map((category) => {
                      const TypeIcon =
                        CATEGORY_ICON[category.slug] ?? TYPE_ICON[category.productType];
                      const selected = category.id === form.categoryId;

                      return (
                        <button
                          type='button'
                          key={category.id}
                          className={`category-option${category.description ? ' is-described' : ''}${selected ? ' is-selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() => handleCategoryChange(category.id)}
                        >
                          <TypeIcon size={16} />
                          <span>
                            {category.name}
                            {category.description && (
                              <small className='font-light'>{category.description}</small>
                            )}
                          </span>
                          {selected && <CheckCircle size={15} className='category-option-check' />}
                        </button>
                      );
                    })}
                  </div>
                  {errors.categoryId && (
                    <small className='text-danger'>{errors.categoryId}</small>
                  )}
                </fieldset>

                <div className='mb-3'>
                  <label className='form-label' htmlFor='producto-tipo'>
                    Clasificación sanitaria
                  </label>
                  <select
                    id='producto-tipo'
                    className='form-control'
                    value={form.productType}
                    onChange={(event) => handleTypeChange(event.target.value as ProductType)}
                  >
                    <option value='' disabled>
                      Selecciona la clasificación ante el INVIMA
                    </option>
                    {PRODUCT_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errors.productType ? (
                    <small className='text-danger'>{errors.productType}</small>
                  ) : (
                    <small className='font-light'>
                      {(type && PRODUCT_TYPE_HELP[type]) ??
                        'Define los documentos que se solicitan para publicar el producto.'}
                    </small>
                  )}
                </div>

                {/* Justo despues de la categoria y antes de todo lo demas: si la
                    respuesta frena el alta, que lo sepa antes de llenar el resto. */}
                {!isEditing && (
                  <fieldset className='mb-3'>
                    <legend className='form-label'>
                      ¿Este producto requiere condiciones especiales de temperatura para su
                      almacenamiento o transporte?
                    </legend>
                    {(
                      [
                        { value: 'no', label: 'No' },
                        { value: 'yes', label: 'Sí' },
                      ] as const
                    ).map((option) => (
                      <div className='form-check form-check-inline' key={option.value}>
                        <input
                          id={`producto-temperatura-${option.value}`}
                          type='radio'
                          name='producto-temperatura'
                          className='form-check-input'
                          checked={needsTemperature === option.value}
                          onChange={() => {
                            setNeedsTemperature(option.value);
                            setErrors((current) => ({ ...current, needsTemperature: undefined }));
                          }}
                        />
                        <label
                          className='form-check-label'
                          htmlFor={`producto-temperatura-${option.value}`}
                        >
                          {option.label}
                        </label>
                      </div>
                    ))}
                    {errors.needsTemperature && (
                      <small className='text-danger d-block'>{errors.needsTemperature}</small>
                    )}
                    {blockedByTemperature && (
                      <div className='alert alert-warning mt-2 mb-0'>
                        En el momento Suminia no comercializará productos que requieran
                        condiciones especiales de temperatura. Estamos avanzando para
                        brindarte un mejor servicio.
                      </div>
                    )}
                  </fieldset>
                )}

                {/* Un medicamento no se describe: se elige del maestro del
                    INVIMA. Aparece con el tipo y no antes, que a quien vende
                    guantes no le sirve de nada.

                    Lo que se gana no es solo ahorrarle cinco campos: dos
                    proveedores que eligen la misma ficha quedan enfrentados, y
                    poder comparar ofertas del mismo medicamento es a lo que el
                    comprador entra a Suminia. */}
                {isMedicine && (
                  <div className='medicine-fields'>
                    <h5>Medicamento del INVIMA</h5>
                    <p className='font-light'>
                      Búscalo y selecciónalo: su composición, su forma farmacéutica y su
                      registro sanitario se toman del catálogo del INVIMA, y tu oferta
                      queda junto a las de los demás proveedores del mismo medicamento.
                    </p>

                    <CatalogMedicinePicker
                      selected={catalogMedicine}
                      onSelect={handleCatalogSelect}
                      error={errors.catalogMedicineId}
                    />
                  </div>
                )}

                <div className='mb-3'>
                  <label className='form-label'>Nombre del producto</label>
                  <input
                    type='text'
                    className='form-control'
                    placeholder='Ej. Catéter intravenoso 22G'
                    value={form.name}
                    onChange={handleChange('name')}
                  />
                  {errors.name && <small className='text-danger'>{errors.name}</small>}
                </div>

                <Row>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>Marca</label>
                    <input
                      type='text'
                      className='form-control'
                      placeholder='Marca comercial'
                      value={form.brand}
                      onChange={handleChange('brand')}
                    />
                    {errors.brand && <small className='text-danger'>{errors.brand}</small>}
                  </Col>
                  {/* La referencia es lo que separa un producto de otro. Dos
                      modelos son dos productos; las presentaciones son las formas
                      de vender uno solo. */}
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>
                      Referencia / modelo{isMedicine && ' (opcional)'}
                    </label>
                    <input
                      type='text'
                      className='form-control'
                      placeholder='Referencia del fabricante'
                      value={form.reference}
                      onChange={handleChange('reference')}
                    />
                    {errors.reference && (
                      <small className='text-danger'>{errors.reference}</small>
                    )}
                  </Col>
                </Row>

                <div className='mb-3'>
                  <label className='form-label'>Fabricante</label>
                  <input
                    type='text'
                    className='form-control'
                    placeholder='Nombre del fabricante'
                    value={form.manufacturer}
                    onChange={handleChange('manufacturer')}
                  />
                </div>

                <div className='mb-3'>
                  <label className='form-label'>Descripción del producto</label>
                  <textarea
                    className='form-control'
                    rows={3}
                    placeholder='Describe las características y aplicaciones del producto.'
                    value={form.description}
                    onChange={handleChange('description')}
                  />
                </div>
              </>
            )}

            {step.id === 'oferta' && (
              <>
                {/* Que presentacion comercial se vende. De aqui sale el CUM,
                    que es lo que enfrenta la caja de 30 de un proveedor con la
                    caja de 30 de otro. */}
                {isMedicine && catalogMedicine && (
                  <div className='mb-3'>
                    <label className='form-label'>Presentación del INVIMA</label>
                    <select
                      className='form-control'
                      value={form.catalogPresentationId}
                      onChange={(event) => handleCatalogPresentation(event.target.value)}
                    >
                      <option value=''>Selecciona la presentación</option>
                      {catalogPresentations.map((presentation) => (
                        <option value={presentation.id} key={presentation.id}>
                          {presentation.cantidad ? `${presentation.cantidad} · ` : ''}
                          {presentation.descripcionComercial ?? `CUM ${presentation.cum}`}
                        </option>
                      ))}
                    </select>
                    {errors.catalogPresentationId ? (
                      <small className='text-danger'>{errors.catalogPresentationId}</small>
                    ) : (
                      <small className='font-light'>
                        Su CUM identifica lo que vendes y permite compararlo.
                      </small>
                    )}
                  </div>
                )}

                <h5 className='form-subtitle'>Primera presentación</h5>
                {/* Un ejemplo resuelto antes de los campos: unidad de venta,
                    contenido y unidad de medida son tres conceptos que solo se
                    entienden juntos, y la explicacion en prosa no bastaba. */}
                <div className='presentation-example' aria-label='Ejemplo de presentación'>
                  <span className='presentation-example-label'>Ejemplo</span>
                  <div className='presentation-example-parts'>
                    <span>
                      <small>Unidad de venta</small>
                      <strong>Frasco</strong>
                    </span>
                    <span>
                      <small>Contenido</small>
                      <strong>500</strong>
                    </span>
                    <span>
                      <small>Unidad de medida</small>
                      <strong>mL</strong>
                    </span>
                    <ArrowRight size={16} className='presentation-example-arrow' />
                    <span className='is-result'>
                      <small>El comprador verá</small>
                      <strong>Frasco x 500 mL</strong>
                    </span>
                  </div>
                </div>

                <Row>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>Unidad de venta</label>
                    <SelectWithCustom
                      options={PACKAGING_SUGGESTIONS}
                      value={form.packaging}
                      onChange={(value) => setField('packaging', value)}
                      emptyLabel='Selecciona la unidad de venta'
                      customPlaceholder='Escribe la unidad de venta'
                    />
                    {errors.packaging ? (
                      <small className='text-danger'>{errors.packaging}</small>
                    ) : (
                      <small className='font-light'>Lo que recibe el comprador por cada pedido.</small>
                    )}
                  </Col>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>Variante (opcional)</label>
                    <input
                      type='text'
                      className='form-control'
                      placeholder='Talla M'
                      value={form.variant}
                      onChange={handleChange('variant')}
                    />
                    <small className='font-light'>Talla, calibre o color, si aplica.</small>
                  </Col>
                </Row>

                {/* El contenido va pegado a la unidad de venta porque es su
                    otra mitad: "Caja" sola no dice nada, "Caja x 50" si. De
                    cantidad y unidad sale ademas el precio por unidad, que es lo
                    que revela que la caja de 100 sale mejor que la de 10. */}
                <Row>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>Contenido</label>
                    <input
                      type='number'
                      min='0'
                      step='any'
                      className='form-control'
                      placeholder='100'
                      value={form.contentQuantity}
                      onChange={handleChange('contentQuantity')}
                    />
                    {errors.contentQuantity && (
                      <small className='text-danger'>{errors.contentQuantity}</small>
                    )}
                  </Col>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>Unidad de medida</label>
                    <SelectWithCustom
                      options={CONTENT_UNITS}
                      value={form.contentUnit}
                      onChange={(value) => setField('contentUnit', value)}
                      emptyLabel='Selecciona la unidad de medida'
                      customPlaceholder='Escribe la unidad de medida'
                    />
                    {errors.contentUnit && (
                      <small className='text-danger'>{errors.contentUnit}</small>
                    )}
                  </Col>
                </Row>

                {/* Lo escrito, compuesto como lo vera el comprador: confirma que
                    los tres campos dicen lo que el proveedor queria decir. */}
                {presentacion && (
                  <p className='presentation-result'>
                    <span className='font-light'>El comprador verá:</span>{' '}
                    <strong>{presentacion}</strong>
                  </p>
                )}

                <h5 className='form-subtitle'>Precio e inventario</h5>
                <Row>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>
                      Tu precio a Suminia {precioPor(form.packaging)} (COP, sin IVA)
                    </label>
                    <MoneyInput
                      decimals
                      value={form.price}
                      onChange={(value) => setField('price', value)}
                    />
                    {errors.price ? (
                      <small className='text-danger'>{errors.price}</small>
                    ) : (
                      unitario && (
                        <small className='font-light'>
                          Equivale a {formatPrice(unitario.valor)} por {unitario.unidad}.
                        </small>
                      )
                    )}
                  </Col>
                  <Col sm='6' className='mb-3'>
                    {ivaField}
                  </Col>
                </Row>

                <Row>
                  <Col sm='6' className='mb-3'>
                    {/* No todo lo que tiene en bodega: lo que reserva para Suminia.
                        Si pone todo, un comprador puede pedir lo que ya vendio
                        por otro lado. */}
                    <label className='form-label'>Inventario disponible para Suminia</label>
                    <input
                      type='number'
                      min='0'
                      className='form-control'
                      value={form.stock}
                      onChange={handleChange('stock')}
                    />
                  </Col>
                  <Col sm='6' className='mb-3'>
                    {/* "del proveedor": el codigo de Suminia es otro (CRS), y un
                        "SKU" a secas se confundia con el. */}
                    <label className='form-label'>SKU del proveedor (opcional)</label>
                    <input
                      type='text'
                      className='form-control'
                      value={form.sku}
                      onChange={handleChange('sku')}
                    />
                  </Col>
                </Row>

                <p className='font-light form-step-note'>
                  Podrás agregar otras presentaciones una vez creado el producto.
                </p>
              </>
            )}

            {step.id === 'tecnica' && (
              <>
                {/* Un medicamento no lo escribe: lo toma del INVIMA. */}
                {isMedicine ? (
                  <p className='font-light'>
                    El registro sanitario se toma del catálogo del INVIMA para el
                    medicamento seleccionado.
                  </p>
                ) : (
                  <div className='mb-3'>
                    <label className='form-label'>Registro sanitario (si aplica)</label>
                    <input
                      type='text'
                      className='form-control'
                      placeholder='INVIMA 2019DM-0019872'
                      value={form.sanitaryRegistration}
                      onChange={handleChange('sanitaryRegistration')}
                    />
                    {errors.sanitaryRegistration ? (
                      <small className='text-danger'>{errors.sanitaryRegistration}</small>
                    ) : (
                      <small className='font-light'>
                        Si lo registras, deberás adjuntar el certificado antes de enviar el
                        producto a revisión.
                      </small>
                    )}
                  </div>
                )}

                {/* Al editar no hay paso de oferta: el IVA queda aqui. */}
                {isEditing && <div className='mb-3'>{ivaField}</div>}

                {/* Caracteristicas propias del producto: material y esterilidad
                    en un insumo. Se guardan en una columna JSONB, de modo que
                    sumar un tipo no pide una migracion. */}
                <div className='mb-3'>
                  <label className='form-label'>Características técnicas</label>
                  <p className='font-light form-step-note'>
                    Agrega cada característica con su valor. Por ejemplo: Material —
                    Nitrilo, o Esterilidad — Estéril.
                  </p>
                  {attributes.map((pair, index) => (
                    <div className='attribute-row' key={index}>
                      <input
                        type='text'
                        className='form-control'
                        placeholder='Material'
                        value={pair.key}
                        onChange={(event) => setAttribute(index, 'key', event.target.value)}
                      />
                      <input
                        type='text'
                        className='form-control'
                        placeholder='Nitrilo'
                        value={pair.value}
                        onChange={(event) => setAttribute(index, 'value', event.target.value)}
                      />
                      <button
                        type='button'
                        className='attribute-remove'
                        aria-label='Quitar característica'
                        onClick={() => removeAttribute(index)}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                  <button
                    type='button'
                    className='btn btn-outline-secondary btn-sm btn-with-icon'
                    onClick={addAttribute}
                  >
                    <Plus size={14} />
                    Agregar característica
                  </button>
                </div>

                <div className='alert alert-info mb-0'>
                  Los documentos del producto —registro sanitario, ficha técnica y ficha
                  de datos de seguridad— se adjuntan una vez creado, desde la lista de
                  tus productos.
                </div>
              </>
            )}

            {step.id === 'vista' && <ProductPreview data={vistaPrevia} />}
          </Panel>

          {generalError && <div className='alert alert-danger mt-3'>{generalError}</div>}
        </form>
      </ModalBody>

      {/* Atras a la izquierda, el avance en el centro y la accion principal a
          la derecha: continuar en cada paso y guardar solo en el ultimo. */}
      <ModalFooter className='steps-footer'>
        {stepIndex > 0 ? (
          <button
            type='button'
            className='btn btn-outline-secondary btn-with-icon'
            onClick={() => goTo(stepIndex - 1)}
          >
            <ArrowLeft size={15} /> Anterior
          </button>
        ) : (
          <button type='button' className='btn btn-outline-secondary' onClick={onClose}>
            Cancelar
          </button>
        )}

        <span className='font-light steps-footer-progress'>
          Paso {stepIndex + 1} de {steps.length}
          {selectedCategory && ` · ${selectedCategory.name}`}
        </span>

        {/* Con key distinta: si fuera el mismo <button> que cambia de tipo,
            el clic en continuar del penultimo paso lo convierte en submit
            antes de que el navegador resuelva el clic, y el producto se
            guardaria sin pasar por la vista previa. */}
        {isLastStep ? (
          <button
            key='guardar'
            type='submit'
            form={FORM_ID}
            className='btn btn-primary'
            disabled={isSaving || blockedByTemperature}
          >
            {isSaving ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear producto'}
          </button>
        ) : (
          <button
            key='continuar'
            type='button'
            className='btn btn-primary btn-with-icon'
            disabled={blockedByTemperature}
            onClick={goNext}
          >
            Continuar <ArrowRight size={15} />
          </button>
        )}
      </ModalFooter>
    </Modal>
  );
};

export default ProductFormModal;
