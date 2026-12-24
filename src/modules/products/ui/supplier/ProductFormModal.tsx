'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle,
  Cpu,
  Clipboard,
  Droplet,
  Eye,
  Grid,
  Package,
  Paperclip,
  Plus,
  PlusSquare,
  Shield,
  Smile,
  Tag,
  X,
} from 'react-feather';
import type { Icon } from 'react-feather';
import { Col, Modal, ModalBody, ModalFooter, ModalHeader, Row } from 'reactstrap';

import { extractErrorMessage, extractFieldErrors } from '@/shared/lib/apiError';
import { FormSteps, MoneyInput, Panel, RequiredMark, SelectWithCustom } from '@/shared/ui';

import {
  useCreateProductMutation,
  useGetCatalogMedicineQuery,
  useGetCategoriesQuery,
  useGetProductQuery,
  useUpdateProductMutation,
} from '../../api/productsApi';
import { attributeSuggestions } from '../../lib/attributeSuggestions';
import {
  fromAttributePairs,
  toAttributePairs,
  type AttributePair,
} from '../../lib/attributes';
import {
  cantidadConUnidad,
  composeDisplayName,
  composePresentationName,
  precioPor,
  precioUnitario,
} from '../../lib/presentationName';
import {
  DOCUMENT_LABEL,
  PRODUCT_TYPE_HELP,
  PRODUCT_TYPE_OPTIONS,
} from '../../lib/productTypes';
import {
  categoryForRegistration,
  describeFromRegistration,
  nameFromRegistration,
} from '../../lib/invimaRegistration';
import { TAX_OPTIONS, defaultTaxCategory, taxLabel } from '../../lib/tax';
import { formatPrice } from '../../lib/productLabels';
import { CONTENT_UNITS, MEDICINE_UNITS, PACKAGING_SUGGESTIONS } from '@/shared/lib/units';
import type {
  CatalogMedicine,
  CatalogMedicineSearchResult,
  CatalogRegistration,
  Product,
  ProductType,
  SanitaryRegime,
  TaxCategory,
} from '../../model/product.types';
import {
  countingUnitFromInvima,
  describeFromInvima,
  readableFromInvima,
  strengthFromInvima,
  suggestFromInvima,
} from '../../lib/commercialName';
import InvimaPicker from './InvimaPicker';
import { ProductDocumentsPanel } from './ProductDocumentsModal';
import { ProductImagesPanel } from './ProductImagesModal';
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

type StepId = 'general' | 'oferta' | 'tecnica' | 'vista' | 'archivos';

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
  /* Despues de crear el producto, y no antes: imagenes y documentos se suben
     a S3 contra un producto que ya existe. Asi el proveedor los adjunta sin
     salir del registro, y si no los tiene a mano los agrega despues. */
  {
    id: 'archivos',
    label: 'Documentos e imágenes',
    title: 'Documentos e imágenes',
    description:
      'El producto quedó guardado como borrador. Adjunta sus imágenes y documentos, o hazlo después desde la lista de tus productos.',
    icon: Paperclip,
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
  udiDi: 'general',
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
  IN_VITRO_REAGENT: Droplet,
  HOUSEHOLD_HYGIENE: Shield,
  NO_SANITARY_AUTHORIZATION: Package,
};

/* El mobiliario es dispositivo medico como los equipos, y con el icono del
   tipo las dos tarjetas salian iguales. */
const CATEGORY_ICON: Record<string, Icon> = {
  mobiliario: Grid,
  /* Dispositivos y equipos son dispositivo medico ante el INVIMA: sin icono
     propio saldrian iguales. */
  'dispositivo-medico': Cpu,
  odontologia: Smile,
};

/* Como se cierra el registro. 'pendiente' es cerrarlo a medias con la X: el
   padre conserva el formulario montado y al volver a abrir sigue donde iba.
   'terminado' es haberlo creado o haberlo cancelado a proposito. */
export type CloseReason = 'pendiente' | 'terminado';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: (reason?: CloseReason) => void;
  /** El registro se retomo de una vez anterior: se avisa y se ofrece empezar de nuevo. */
  resumed?: boolean;
  /** Descarta el borrador y abre el registro vacio. */
  onRestart?: () => void;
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
  udiDi: '',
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
  /* Solo en medicamentos: con registro del INVIMA se elige del maestro; un
     MVND se describe a mano y se respalda con su autorizacion de importacion. */
  sanitaryRegime: 'INVIMA_REGISTRATION' as SanitaryRegime,
};

type FormState = typeof INITIAL;

const toFormState = (product?: Product | null): FormState => {
  if (!product) return INITIAL;

  return {
    ...INITIAL,
    name: product.name,
    categoryId: product.categoryId,
    productType: product.type,
    sanitaryRegime: product.sanitaryRegime ?? 'INVIMA_REGISTRATION',
    brand: product.brand ?? '',
    manufacturer: product.manufacturer ?? '',
    reference: product.reference ?? '',
    udiDi: product.udiDi ?? '',
    sanitaryRegistration: product.sanitaryRegistration ?? '',
    description: product.description ?? '',
    taxCategory: product.taxCategory,
  };
};

const ProductFormModal = ({
  isOpen,
  onClose,
  product,
  resumed = false,
  onRestart,
}: ProductFormModalProps) => {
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
  const isDevice = type === 'MEDICAL_DEVICE';
  /* Sin autorizacion sanitaria no hay registro que declarar. */
  const withoutAuthorization = type === 'NO_SANITARY_AUTHORIZATION';
  /* Un MVND es medicamento pero no esta en el maestro del INVIMA: todo lo que
     sale del catalogo —buscador, presentacion, CUM— no aplica. */
  const isMvnd = isMedicine && form.sanitaryRegime === 'MVND';
  const usesInvima = isMedicine && !isMvnd;
  /* La categoria Medicamentos fija la clasificacion sanitaria: un producto de
     esa categoria no puede ser otra cosa. */
  /* El registro de dispositivo, reactivo o producto de higiene elegido en el
     buscador. No se guarda con el producto: sus datos se copian al formulario. */
  const [registration, setRegistration] = useState<CatalogRegistration | null>(null);
  const medicineCategory =
    categories.find((category) => category.id === form.categoryId)?.productType === 'MEDICINE';
  /* La fija tambien el registro elegido en el buscador del INVIMA: la
     clasificacion es la del registro, no una que se escoge. */
  const typeLocked = medicineCategory || Boolean(registration);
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
  /* Lo que el producto hereda de la ficha maestra al crearse: los soportes del
     medicamento y, si hay, las imagenes de la presentacion elegida. */
  const sharedFiles = catalogDetail?.data.shared;
  const sharedItems = [
    ...(sharedFiles?.documentTypes ?? []).map((type) => DOCUMENT_LABEL[type].toLowerCase()),
    ...(form.catalogPresentationId &&
    sharedFiles?.imagePresentationIds.includes(form.catalogPresentationId)
      ? ['imágenes']
      : []),
  ];
  /* "registro sanitario, ficha técnica e imágenes": la ultima conjuncion es
     "e" ante un sonido de i. Con un solo soporte el participio concuerda con
     el; con varios va en masculino plural. */
  const sharedSentence = (() => {
    if (sharedItems.length === 0) return '';
    const last = sharedItems[sharedItems.length - 1];
    const lista =
      sharedItems.length === 1
        ? last
        : `${sharedItems.slice(0, -1).join(', ')} ${/^h?[ií]/.test(last) ? 'e' : 'y'} ${last}`;
    const aprobado =
      sharedItems.length > 1
        ? 'aprobados'
        : last === 'imágenes'
          ? 'aprobadas'
          : last.startsWith('ficha')
            ? 'aprobada'
            : 'aprobado';
    return `Este medicamento cuenta con ${lista} ${aprobado} por la Dirección Técnica. Se asociarán automáticamente a tu producto.`;
  })();
  const presentacionInvima =
    catalogPresentations.find((item) => item.id === form.catalogPresentationId) ?? null;
  const concentracionInvima = catalogMedicine
    ? strengthFromInvima(
        catalogMedicine.principiosActivos,
        presentacionInvima?.unidadReferencia ?? null,
      )
    : '';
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

  /* Cambiar de regimen descarta lo que solo valia en el otro: el medicamento
     del maestro y su presentacion, o el numero de autorizacion. */
  const handleRegimeChange = (next: SanitaryRegime) => {
    if (next === form.sanitaryRegime) return;
    setForm((current) => ({
      ...current,
      sanitaryRegime: next,
      catalogPresentationId: '',
      sanitaryRegistration: '',
    }));
    setCatalogMedicine(null);
    setErrors((current) => ({
      ...current,
      catalogMedicineId: undefined,
      catalogPresentationId: undefined,
      sanitaryRegistration: undefined,
    }));
  };

  /* La categoria propone su tipo cada vez que cambia. Antes solo lo hacia la
     primera: quien elegia otra categoria y volvia a Medicamentos se quedaba
     con la clasificacion anterior y sin el buscador del INVIMA. */
  const handleCategoryChange = (categoryId: string) => {
    const propuesto = categories.find((category) => category.id === categoryId)?.productType;
    setForm((current) => ({ ...current, categoryId }));
    /* Con un registro elegido manda el registro, salvo que se pase a
       Medicamentos: ahi el registro de dispositivo ya no aplica. */
    if (registration && propuesto !== 'MEDICINE') {
      setErrors((current) => ({ ...current, categoryId: undefined }));
      setGeneralError(null);
      return;
    }
    if (registration) setRegistration(null);
    if (propuesto) handleTypeChange(propuesto);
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
      /* La unidad se deduce de la del INVIMA: "VIAL" se cuenta en viales y
         "TABLETA RECUBIERTA" en tabletas. */
      contentUnit: elegida?.cantidad ? countingUnitFromInvima(elegida) : current.contentUnit,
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
    /* Elegir el medicamento manda: el nombre comercial, la marca y la
       descripcion se llenan con lo del INVIMA aunque ya hubiera algo escrito.
       Lo escrito antes de buscar suele ser un borrador o algo copiado de otra
       parte, y conservarlo dejaba un nombre que no correspondia al registro.
       Despues de elegir se pueden ajustar. */
    const sugerido = medicine ? suggestFromInvima(medicine.producto) : null;
    setForm((current) => ({
      ...current,
      catalogPresentationId: '',
      ...(sugerido && {
        name: sugerido.name,
        brand: sugerido.brand,
        description: describeFromInvima(sugerido.name, medicine!),
      }),
    }));
    setErrors((current) => ({ ...current, catalogMedicineId: undefined, name: undefined }));
  };

  /* Elegir un medicamento en el buscador lo deja como medicamento con registro
     del INVIMA, en la categoria Medicamentos, aunque antes se hubiera elegido
     otra cosa. */
  const handleInvimaMedicine = (medicine: CatalogMedicineSearchResult | null) => {
    if (medicine) {
      setRegistration(null);
      const medicamentos = categories.find((category) => category.productType === 'MEDICINE');
      if (medicamentos) setForm((current) => ({ ...current, categoryId: medicamentos.id }));
      handleTypeChange('MEDICINE');
      setForm((current) => ({ ...current, sanitaryRegime: 'INVIMA_REGISTRATION' }));
      setErrors((current) => ({ ...current, categoryId: undefined }));
    } else {
      /* Igual que con un registro: quitarlo deshace lo que diligencio. */
      setForm((current) => ({
        ...current,
        categoryId: '',
        productType: '',
        name: '',
        description: '',
        brand: '',
      }));
    }
    handleCatalogSelect(medicine);
  };

  /* Un registro de dispositivo, reactivo o producto de higiene diligencia todo
     lo que el INVIMA declara: clasificacion sanitaria y comercial, nombre,
     marca, fabricante, registro y descripcion. Igual que con un medicamento,
     elegir manda sobre lo escrito antes, y despues se puede ajustar. La
     referencia y el UDI-DI no estan en el registro: esos los escribe el
     proveedor. */
  const handleInvimaRegistration = (next: CatalogRegistration | null) => {
    setRegistration(next);
    /* Quitar el registro para elegir otro deshace lo que diligencio: si no,
       el formulario quedaba con los datos de un producto que ya no es el
       elegido. */
    if (!next) {
      setForm((current) => ({
        ...current,
        categoryId: '',
        productType: '',
        name: '',
        description: '',
        sanitaryRegistration: '',
        brand: '',
        manufacturer: '',
      }));
      return;
    }
    setCatalogMedicine(null);
    handleTypeChange(next.productType);
    const categoria = categoryForRegistration(next, categories);
    const name = nameFromRegistration(next);
    setForm((current) => ({
      ...current,
      categoryId: categoria?.id ?? current.categoryId,
      name,
      description: describeFromRegistration(name, next),
      sanitaryRegistration: next.registroSanitario,
      brand: next.marca ?? '',
      manufacturer: next.fabricante ?? '',
    }));
    setErrors((current) => ({
      ...current,
      categoryId: undefined,
      productType: undefined,
      name: undefined,
      brand: undefined,
      sanitaryRegistration: undefined,
    }));
  };

  /* Si la descripcion sigue siendo la generada, se rehace con el nombre nuevo:
     de lo contrario quedaria hablando de un nombre que ya no es el del
     producto. Si el proveedor ya la edito, no se toca. */
  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    const name = event.target.value;
    setForm((current) => ({
      ...current,
      name,
      ...(isMedicine &&
        catalogMedicine &&
        current.description === describeFromInvima(current.name, catalogMedicine) && {
          description: describeFromInvima(name, catalogMedicine),
        }),
      ...(registration &&
        current.description === describeFromRegistration(current.name, registration) && {
          description: describeFromRegistration(name, registration),
        }),
    }));
    setErrors((current) => ({ ...current, name: undefined }));
    setGeneralError(null);
  };

  const setAttribute = (index: number, field: keyof AttributePair, value: string) => {
    setAttributes((current) =>
      current.map((pair, i) => (i === index ? { ...pair, [field]: value } : pair)),
    );
  };

  const addAttribute = () => setAttributes((current) => [...current, { key: '', value: '' }]);

  /* Agrega la caracteristica sugerida. Ocupa la primera fila vacia si la hay,
     para no dejar una fila en blanco encima. La via de administracion de un
     medicamento ya la dice el INVIMA: se trae con su valor. */
  const addSuggestedAttribute = (key: string) => {
    /* El buscador no trae las vias; las trae el detalle del medicamento. */
    const vias = catalogDetail?.data.viasAdministracion ?? catalogMedicine?.viasAdministracion ?? [];
    const value =
      key === 'Vía de administración' && vias.length
        ? vias.map((via) => readableFromInvima(via)).join(', ')
        : '';
    setAttributes((current) => {
      const vacia = current.findIndex((pair) => !pair.key.trim() && !pair.value.trim());
      if (vacia === -1) return [...current, { key, value }];
      return current.map((pair, i) => (i === vacia ? { key, value } : pair));
    });
  };

  const removeAttribute = (index: number) =>
    setAttributes((current) => current.filter((_, i) => i !== index));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Ingresa el nombre del producto';
    if (!form.categoryId) next.categoryId = 'Selecciona una categoría';
    if (!form.productType) next.productType = 'Selecciona la clasificación sanitaria';
    /* Las dos las exige el backend para enviar a revision: se piden aqui para
       que el proveedor no se entere al final, con el producto ya creado. */
    if (!form.brand.trim()) next.brand = 'Indica la marca';
    if (!isMedicine && !form.reference.trim()) next.reference = 'Indica la referencia o el modelo';
    if (!isEditing && !needsTemperature)
      next.needsTemperature = 'Responde si requiere condiciones especiales de temperatura';

    /* Un medicamento se elige del maestro: es lo que lo identifica y lo que
       pone su oferta al lado de las de otros proveedores. El backend lo rechaza
       igual; aqui se avisa antes de mandar. */
    if (isMvnd) {
      if (!form.sanitaryRegistration.trim())
        next.sanitaryRegistration = 'Ingresa el número de la autorización de importación';
    } else if (isMedicine) {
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
  const steps = isEditing
    ? STEPS.filter((item) => item.id !== 'oferta' && item.id !== 'archivos')
    : STEPS;
  const [stepIndex, setStepIndex] = useState(0);
  /* Hasta donde se llego validando. Los pasos ya superados se pueden abrir
     desde la franja; los siguientes, solo continuando. Al editar el producto
     ya existe completo, de modo que se puede ir a cualquiera. */
  const [reached, setReached] = useState(isEditing ? steps.length - 1 : 0);
  const step = steps[stepIndex];
  /* Se guarda en la vista previa; el paso de archivos viene despues. */
  const isLastStep = step.id === 'vista';
  /* El producto recien creado, para el paso de archivos. Se vuelve a leer
     del servidor para que cada imagen o documento subido aparezca. */
  const [created, setCreated] = useState<Product | null>(null);
  const { data: createdData } = useGetProductQuery(created?.id ?? '', { skip: !created });
  const createdProduct = createdData?.data ?? created;
  const [galleryZoomed, setGalleryZoomed] = useState(false);

  /* En un MVND el numero de autorizacion se pide en el paso 1, junto al
     regimen; en lo demas el registro sanitario es de la informacion tecnica. */
  const stepOf = (field: string): StepId => {
    if (field === 'taxCategory' && isEditing) return 'tecnica';
    if (field === 'sanitaryRegistration' && isMvnd) return 'general';
    return FIELD_STEP[field] ?? 'general';
  };

  const missingCount = Object.values(errors).filter(Boolean).length;

  const goTo = (index: number) => {
    setStepIndex(index);
    setGeneralError(null);
  };

  /* Cada paso empieza arriba. El cuerpo del modal es el que se desplaza y
     conservaba la posicion del paso anterior: se entraba al paso 2 por la
     mitad, sin ver la franja ni el primer campo. */
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    headRef.current?.closest('.modal-body')?.scrollTo({ top: 0 });
  }, [stepIndex]);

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
      reference: isMedicine ? null : form.reference.trim() || null,
      udiDi: isDevice ? form.udiDi.trim() || null : null,
      /* Un medicamento con registro no lo declara: lo lee del maestro del
         INVIMA. Un MVND guarda aqui el numero de su autorizacion. */
      sanitaryRegistration:
        usesInvima || withoutAuthorization ? null : form.sanitaryRegistration.trim() || null,
      ...(isMedicine && { sanitaryRegime: form.sanitaryRegime }),
      description: form.description.trim() || undefined,
      taxCategory: form.taxCategory,
      /* null y no undefined al quitarlo: undefined significaria "no lo toques"
         y el enlace se quedaria puesto en un producto que ya no es medicamento. */
      catalogMedicineId: usesInvima ? (catalogMedicine?.id ?? null) : null,
      attributes: fromAttributePairs(attributes),
    };

    try {
      if (product) {
        await updateProduct({ id: product.id, data: common }).unwrap();
      } else {
        const result = await createProduct({
          ...common,
          presentations: [
            {
              variant: isMedicine ? undefined : form.variant.trim() || undefined,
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
        setCreated(result.data);
        const archivos = steps.findIndex((item) => item.id === 'archivos');
        setReached(archivos);
        setErrors({});
        return goTo(archivos);
      }

      setForm(toFormState(product));
      setAttributes(toAttributePairs(product?.attributes));
      setErrors({});
      onClose('terminado');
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
        variant: isMedicine ? '' : form.variant,
      });
  const unitario = precioUnitario(form.price, form.contentQuantity, form.contentUnit);

  const vistaPrevia: ProductPreviewData = {
    name: form.name.trim(),
    categoryName: categories.find((category) => category.id === form.categoryId)?.name ?? '',
    brand: form.brand.trim(),
    manufacturer: form.manufacturer.trim(),
    /* Un medicamento no lo escribe: es el del registro del INVIMA. */
    sanitaryRegistration: usesInvima
      ? (catalogMedicine?.registroSanitario ?? '')
      : withoutAuthorization
        ? ''
        : form.sanitaryRegistration.trim(),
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
      <label className='form-label'>
        IVA
        <RequiredMark />
      </label>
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
  const sugerencias = attributeSuggestions(selectedCategory?.slug, type);
  const sugerenciasPendientes = sugerencias.filter(
    (sugerencia) =>
      !attributes.some(
        (pair) => pair.key.trim().toLowerCase() === sugerencia.key.toLowerCase(),
      ),
  );

  /* Cerrar con la X o con Escape no descarta nada si el registro va a medias:
     el padre lo guarda y al volver a "Registrar producto" sigue donde iba. Ya
     creado el producto, o sin nada escrito, no hay borrador que guardar. */
  const hasDraft =
    !isEditing &&
    !created &&
    (stepIndex > 0 ||
      Boolean(form.categoryId || form.name.trim() || catalogMedicine || registration || needsTemperature));
  const closeWithX = () => onClose(hasDraft ? 'pendiente' : 'terminado');

  return (
    <Modal
      className='add-address-modal product-form-modal modal-sticky-footer'
      centered
      scrollable
      isOpen={isOpen}
      toggle={closeWithX}
      /* Un clic fuera del recuadro no cierra: se perdia el registro a medias
         por un clic sin intencion. Se cierra con la X, Cancelar o Escape. */
      backdrop='static'
      /* Con una foto ampliada, Escape cierra la foto y no el registro. */
      keyboard={!galleryZoomed}
    >
      {/* Vacia a proposito: el tema posiciona el boton de cierre fuera del
          marco y le da padding cero a la cabecera. */}
      <ModalHeader toggle={closeWithX}></ModalHeader>

      <ModalBody>
        <div className='product-form-head' ref={headRef}>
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
        {/* Creado el producto ya no se vuelve atras: lo que falte corregir
            se edita desde la lista. */}
        <FormSteps
          steps={steps}
          current={stepIndex}
          reached={reached}
          onSelect={created ? undefined : goTo}
        />

        {resumed && !created && (
          <div className='alert alert-info draft-resumed'>
            <span>Se recuperó el registro que dejaste sin terminar.</span>
            {onRestart && (
              <button type='button' className='btn btn-outline-secondary btn-sm' onClick={onRestart}>
                Empezar de nuevo
              </button>
            )}
          </div>
        )}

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
                {/* Lo primero que se diligencia: si el producto esta en el
                    INVIMA, de el salen la clasificacion sanitaria y los datos
                    del registro. Un medicamento con registro tiene que estar
                    aqui; lo demas, si no aparece, se escribe a mano. */}
                <div className='medicine-fields'>
                  <h5>
                    Buscador del INVIMA
                    {usesInvima && <RequiredMark />}
                  </h5>
                  <p className='font-light'>
                    Busca tu producto por nombre, marca, registro sanitario, principio activo
                    o CUM. Al seleccionarlo, la clasificación sanitaria y los datos del
                    registro se diligencian automáticamente. Si no lo encuentras, continúa
                    y diligéncialos a mano.
                  </p>

                  <InvimaPicker
                    selected={catalogMedicine}
                    onSelect={handleInvimaMedicine}
                    selectedRegistration={registration}
                    onSelectRegistration={handleInvimaRegistration}
                    error={errors.catalogMedicineId}
                  />
                </div>

                {/* Dos clasificaciones y no una: la comercial es como lo
                    encuentra el comprador; la sanitaria, lo que exige el
                    INVIMA. Una jeringa va en "Insumos y dispositivos medicos"
                    y ante el INVIMA es un dispositivo. En tarjetas y no en una
                    lista desplegable: son pocas y se eligen de un vistazo. */}
                <fieldset className='mb-3'>
                  <legend className='form-label'>
                    Clasificación comercial
                    <RequiredMark />
                  </legend>
                  <small className='font-light d-block mb-2'>
                    Selecciona la categoría en la que se comercializará tu producto.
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

                {/* En Medicamentos la clasificacion queda asignada: el producto
                    se identifica en el buscador del INVIMA. En las demas
                    categorias la propone la categoria y el proveedor la
                    confirma o la cambia. */}
                <fieldset className='mb-3'>
                  <legend className='form-label'>
                    Clasificación sanitaria
                    <RequiredMark />
                  </legend>
                  <small className='font-light d-block mb-2'>
                    {registration
                      ? 'Asignada automáticamente según el registro sanitario seleccionado en el buscador del INVIMA.'
                      : typeLocked
                        ? 'Asignada automáticamente: el medicamento se identifica en el catálogo del INVIMA.'
                        : 'Selecciona la clasificación sanitaria aplicable al producto.'}
                  </small>
                  {PRODUCT_TYPE_OPTIONS.map((option) => (
                    <div className='form-check' key={option.value}>
                      <input
                        className='form-check-input'
                        type='radio'
                        id={`producto-tipo-${option.value}`}
                        name='producto-tipo'
                        disabled={typeLocked}
                        checked={form.productType === option.value}
                        onChange={() => handleTypeChange(option.value)}
                      />
                      <label
                        className='form-check-label'
                        htmlFor={`producto-tipo-${option.value}`}
                      >
                        {option.label}
                      </label>
                    </div>
                  ))}
                  {errors.productType ? (
                    <small className='text-danger d-block'>{errors.productType}</small>
                  ) : (
                    <small className='font-light d-block mt-1'>
                      {isMvnd
                        ? 'Se comercializa con autorización de importación del INVIMA, y pide adjuntarla junto con la ficha técnica.'
                        : null}
                      {!isMvnd &&
                        ((type && PRODUCT_TYPE_HELP[type]) ??
                          'Define los documentos que se solicitan para publicar el producto.')}
                    </small>
                  )}
                </fieldset>

                {/* Justo despues de la categoria y antes de todo lo demas: si la
                    respuesta frena el alta, que lo sepa antes de llenar el resto. */}
                {!isEditing && (
                  <fieldset className='mb-3'>
                    <legend className='form-label'>
                      ¿Este producto requiere condiciones especiales de temperatura para su
                      almacenamiento o transporte?
                      <RequiredMark />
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
                  <fieldset className='mb-3'>
                    <legend className='form-label'>
                      Régimen sanitario aplicable
                      <RequiredMark />
                    </legend>
                    {(
                      [
                        { value: 'INVIMA_REGISTRATION', label: 'Registro sanitario INVIMA' },
                        { value: 'MVND', label: 'Medicamento vital no disponible (MVND)' },
                      ] as const
                    ).map((option) => (
                      <div className='form-check' key={option.value}>
                        <input
                          className='form-check-input'
                          type='radio'
                          id={`producto-regimen-${option.value}`}
                          name='producto-regimen'
                          checked={form.sanitaryRegime === option.value}
                          onChange={() => handleRegimeChange(option.value)}
                        />
                        <label
                          className='form-check-label'
                          htmlFor={`producto-regimen-${option.value}`}
                        >
                          {option.label}
                        </label>
                      </div>
                    ))}
                  </fieldset>
                )}

                {isMvnd && (
                  <div className='mb-3'>
                    <label className='form-label' htmlFor='producto-autorizacion'>
                      Número de autorización de importación
                      <RequiredMark />
                    </label>
                    <input
                      id='producto-autorizacion'
                      type='text'
                      className='form-control'
                      placeholder='Ej. Autorización INVIMA 2025-000000'
                      value={form.sanitaryRegistration}
                      onChange={handleChange('sanitaryRegistration')}
                    />
                    {errors.sanitaryRegistration ? (
                      <small className='text-danger'>{errors.sanitaryRegistration}</small>
                    ) : (
                      <small className='font-light'>
                        Un MVND no figura en el catálogo del INVIMA: se comercializa con la
                        autorización de importación, que se adjunta en el último paso.
                      </small>
                    )}
                  </div>
                )}

                <div className='mb-3'>
                  <label className='form-label'>
                    {isMedicine ? 'Nombre comercial del producto' : 'Nombre del producto'}
                    <RequiredMark />
                  </label>
                  <input
                    type='text'
                    className='form-control'
                    placeholder={isMedicine ? 'Ej. Melfaseven 50 mg' : 'Ej. Catéter intravenoso 22G'}
                    value={form.name}
                    onChange={handleNameChange}
                  />
                  {errors.name && <small className='text-danger'>{errors.name}</small>}
                </div>

                <Row>
                  {/* Del INVIMA y no editable: es dato sanitario, y pedirlo
                      otra vez abriria la puerta a que no coincida con el
                      registro. Se muestra aqui porque es lo que identifica al
                      medicamento junto al nombre comercial. */}
                  {usesInvima && (
                    <Col sm='12' className='mb-3'>
                      <label className='form-label' htmlFor='producto-principio'>
                        {(catalogMedicine?.principiosActivos.length ?? 0) > 1
                          ? 'Principios activos'
                          : 'Principio activo'}
                      </label>
                      <input
                        id='producto-principio'
                        type='text'
                        className='form-control'
                        disabled
                        readOnly
                        placeholder='Se toma del medicamento seleccionado'
                        value={
                          catalogMedicine?.principiosActivos.map((p) => p.nombre).join(' + ') ?? ''
                        }
                      />
                    </Col>
                  )}
                  <Col sm={isMedicine ? '12' : '6'} className='mb-3'>
                    <label className='form-label'>
                      Marca
                      <RequiredMark />
                    </label>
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
                      de vender uno solo. Un medicamento no tiene modelo: lo
                      identifica su registro del INVIMA, y el campo se omite. */}
                  {!isMedicine && (
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>
                      Referencia / modelo
                      <RequiredMark />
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
                  )}
                  {isDevice && (
                    <Col sm='12' className='mb-3'>
                      <label className='form-label' htmlFor='producto-udi'>
                        Identificador UDI-DI
                      </label>
                      <input
                        id='producto-udi'
                        type='text'
                        className='form-control'
                        placeholder='Ej. 07612345678900'
                        maxLength={60}
                        value={form.udiDi}
                        onChange={handleChange('udiDi')}
                      />
                      {errors.udiDi ? (
                        <small className='text-danger'>{errors.udiDi}</small>
                      ) : (
                        <small className='font-light'>
                          El identificador del dispositivo asignado por el fabricante en el
                          sistema de identificación única (UDI).
                        </small>
                      )}
                    </Col>
                  )}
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
                    rows={isMedicine ? 4 : 3}
                    placeholder='Describe las características y aplicaciones del producto.'
                    value={form.description}
                    onChange={handleChange('description')}
                  />
                  {isMedicine && catalogMedicine && (
                    <small className='font-light'>
                      Se genera con la información del INVIMA. Puedes ajustarla.
                    </small>
                  )}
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
                    <label className='form-label'>
                      Presentación del INVIMA
                      <RequiredMark />
                    </label>
                    <select
                      className={`form-control${
                        form.catalogPresentationId ? '' : ' is-awaiting'
                      }${errors.catalogPresentationId ? ' is-invalid' : ''}`}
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
                    {errors.catalogPresentationId && (
                      <small className='text-danger'>{errors.catalogPresentationId}</small>
                    )}
                  </div>
                )}

                {/* CUM e IUM son dos codigos distintos y hay compradores que
                    piden uno u otro, de modo que van en casillas separadas. Los
                    dos salen del INVIMA y no se editan. */}
                {isMedicine && catalogMedicine && (
                  <Row>
                    <Col sm='4' className='mb-3'>
                      <label className='form-label' htmlFor='producto-cum'>
                        CUM
                      </label>
                      <input
                        id='producto-cum'
                        type='text'
                        className='form-control'
                        disabled
                        readOnly
                        placeholder='Se toma de la presentación'
                        value={presentacionInvima?.cum ?? ''}
                      />
                      <small className='font-light'>Código Único de Medicamentos.</small>
                    </Col>
                    <Col sm='4' className='mb-3'>
                      <label className='form-label' htmlFor='producto-ium'>
                        IUM
                      </label>
                      <input
                        id='producto-ium'
                        type='text'
                        className='form-control'
                        disabled
                        readOnly
                        placeholder={
                          presentacionInvima
                            ? 'El INVIMA no lo registra para esta presentación'
                            : 'Se toma de la presentación'
                        }
                        value={presentacionInvima?.ium ?? ''}
                      />
                      <small className='font-light'>Identificador Único de Medicamento.</small>
                    </Col>
                    {/* La forma farmaceutica distingue dos medicamentos con el
                        mismo principio activo —el melfalan se vende en polvo
                        para reconstituir y en tabletas—, y la concentracion es
                        lo que en otros productos seria el contenido. Las dos
                        vienen del registro. */}
                    <Col sm='4' className='mb-3'>
                      <label className='form-label' htmlFor='producto-concentracion'>
                        Concentración
                      </label>
                      <input
                        id='producto-concentracion'
                        type='text'
                        className='form-control'
                        disabled
                        readOnly
                        placeholder='Se toma de la presentación'
                        value={concentracionInvima}
                      />
                    </Col>
                    <Col sm='12' className='mb-3'>
                      <label className='form-label' htmlFor='producto-forma'>
                        Forma farmacéutica
                      </label>
                      <input
                        id='producto-forma'
                        type='text'
                        className='form-control'
                        disabled
                        readOnly
                        value={
                          catalogMedicine.formaFarmaceutica
                            ? readableFromInvima(catalogMedicine.formaFarmaceutica)
                            : 'No registrada en el INVIMA'
                        }
                      />
                    </Col>
                  </Row>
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
                      <strong>{isMedicine ? 'Caja' : 'Frasco'}</strong>
                    </span>
                    <span>
                      <small>{isMedicine ? 'Cantidad de unidades' : 'Contenido'}</small>
                      <strong>{isMedicine ? '30' : '500'}</strong>
                    </span>
                    <span>
                      <small>{isMedicine ? 'Unidad' : 'Unidad de medida'}</small>
                      <strong>{isMedicine ? 'Tableta' : 'mL'}</strong>
                    </span>
                    <ArrowRight size={16} className='presentation-example-arrow' />
                    <span className='is-result'>
                      <small>El comprador verá</small>
                      <strong>{isMedicine ? 'Caja x 30 tabletas' : 'Frasco x 500 mL'}</strong>
                    </span>
                  </div>
                </div>

                <Row>
                  <Col sm={isMedicine ? '12' : '6'} className='mb-3'>
                    <label className='form-label'>
                      Unidad de venta
                      <RequiredMark />
                    </label>
                    <SelectWithCustom
                      options={PACKAGING_SUGGESTIONS}
                      value={form.packaging}
                      onChange={(value) => setField('packaging', value)}
                      className={
                        errors.packaging
                          ? 'is-invalid'
                          : !form.packaging && (!usesInvima || form.catalogPresentationId)
                            ? 'is-awaiting'
                            : undefined
                      }
                      emptyLabel='Selecciona la unidad de venta'
                      customPlaceholder='Escribe la unidad de venta'
                    />
                    {errors.packaging ? (
                      <small className='text-danger'>{errors.packaging}</small>
                    ) : (
                      <small className='font-light'>Lo que recibe el comprador por cada pedido.</small>
                    )}
                  </Col>
                  {/* Talla, calibre o color no aplican a un medicamento: lo que
                      distingue una presentacion de otra ya es su CUM. */}
                  {!isMedicine && (
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>Variante</label>
                    <input
                      type='text'
                      className='form-control'
                      placeholder='Talla M'
                      value={form.variant}
                      onChange={handleChange('variant')}
                    />
                    <small className='font-light'>Talla, calibre o color, si aplica.</small>
                  </Col>
                  )}
                </Row>

                {/* El contenido va pegado a la unidad de venta porque es su
                    otra mitad: "Caja" sola no dice nada, "Caja x 50" si. De
                    cantidad y unidad sale ademas el precio por unidad, que es lo
                    que revela que la caja de 100 sale mejor que la de 10. */}
                <Row>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>
                      {isMedicine ? 'Cantidad de unidades' : 'Contenido'}
                      <RequiredMark />
                    </label>
                    <input
                      type='number'
                      min='0'
                      step='any'
                      className='form-control'
                      placeholder={isMedicine ? '30' : '100'}
                      value={form.contentQuantity}
                      onChange={handleChange('contentQuantity')}
                    />
                    {errors.contentQuantity ? (
                      <small className='text-danger'>{errors.contentQuantity}</small>
                    ) : (
                      isMedicine && (
                        <small className='font-light'>
                          Número de tabletas, viales o ampollas que contiene la unidad de venta.
                        </small>
                      )
                    )}
                  </Col>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>
                      {isMedicine ? 'Unidad' : 'Unidad de medida'}
                      <RequiredMark />
                    </label>
                    <SelectWithCustom
                      options={isMedicine ? MEDICINE_UNITS : CONTENT_UNITS}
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
                    <strong>
                      {isMedicine
                        ? composeDisplayName(form.name, presentacion)
                        : presentacion}
                    </strong>
                    {isMedicine && catalogMedicine?.formaFarmaceutica && (
                      <span className='font-light'>
                        {'\u00a0·\u00a0'}
                        {readableFromInvima(catalogMedicine.formaFarmaceutica)}
                      </span>
                    )}
                  </p>
                )}

                <h5 className='form-subtitle'>Precio e inventario</h5>
                <Row>
                  <Col sm='6' className='mb-3'>
                    <label className='form-label'>
                      Tu precio a Suminia {precioPor(form.packaging)}{' '}
                      <span className='label-tail'>
                        (COP, sin IVA)
                        <RequiredMark />
                      </span>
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
                    <label className='form-label'>SKU del proveedor</label>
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
                {/* Un medicamento no lo escribe aqui: con registro lo toma del
                    INVIMA, y un MVND declaro su autorizacion en el paso 1. */}
                {isMvnd ? null : withoutAuthorization ? (
                  <p className='font-light'>
                    Este producto no requiere autorización sanitaria: no se solicita
                    registro sanitario.
                  </p>
                ) : isMedicine ? (
                  <p className='font-light'>
                    El registro sanitario se toma del catálogo del INVIMA para el
                    medicamento seleccionado.
                  </p>
                ) : (
                  <div className='mb-3'>
                    <label className='form-label'>Registro sanitario</label>
                    <input
                      type='text'
                      className='form-control'
                      placeholder='INVIMA 2019DM-0019872'
                      disabled={Boolean(registration)}
                      value={form.sanitaryRegistration}
                      onChange={handleChange('sanitaryRegistration')}
                    />
                    {errors.sanitaryRegistration ? (
                      <small className='text-danger'>{errors.sanitaryRegistration}</small>
                    ) : (
                      <small className='font-light'>
                        {registration
                          ? 'Tomado del registro seleccionado en el buscador del INVIMA. Deberás adjuntar el certificado antes de enviar el producto a revisión.'
                          : 'Si lo registras, deberás adjuntar el certificado antes de enviar el producto a revisión.'}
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
                    Agrega cada característica con su valor. Para{' '}
                    {selectedCategory?.name.toLowerCase() ?? 'este tipo de producto'} se
                    recomiendan las siguientes:
                  </p>
                  {sugerenciasPendientes.length > 0 && (
                    <div className='attribute-suggestions'>
                      {sugerenciasPendientes.map((sugerencia) => (
                        <button
                          type='button'
                          key={sugerencia.key}
                          className='filter-chip is-add'
                          onClick={() => addSuggestedAttribute(sugerencia.key)}
                        >
                          <Plus size={13} />
                          <span>{sugerencia.key}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {attributes.map((pair, index) => (
                    <div className='attribute-row' key={index}>
                      <input
                        type='text'
                        className='form-control'
                        placeholder={sugerencias[0].key}
                        value={pair.key}
                        onChange={(event) => setAttribute(index, 'key', event.target.value)}
                      />
                      <input
                        type='text'
                        className='form-control'
                        placeholder={
                          sugerencias.find((item) => item.key === pair.key)?.example ??
                          sugerencias[0].example
                        }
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

                {/* Si otro proveedor ya publico este medicamento, lo que direccion
                    tecnica le aprobo pasa a este producto al crearlo: el
                    proveedor no vuelve a subir el registro ni las fotos. */}
                {!isEditing && isMedicine && sharedItems.length > 0 ? (
                  <div className='alert alert-info mb-0 shared-files-note'>
                    <strong>Información técnica verificada por Suminia</strong>
                    <span>{sharedSentence}</span>
                  </div>
                ) : (
                  <div className='alert alert-info mb-0'>
                    {isEditing
                      ? 'Los documentos y las imágenes del producto se gestionan desde la lista de tus productos.'
                      : 'Los documentos y las imágenes se adjuntan en el último paso, una vez creado el producto.'}
                  </div>
                )}
              </>
            )}

            {step.id === 'vista' && <ProductPreview data={vistaPrevia} />}

            {step.id === 'archivos' && createdProduct && (
              <div className='product-files-step'>
                <ProductImagesPanel product={createdProduct} onZoomChange={setGalleryZoomed} />
                <ProductDocumentsPanel product={createdProduct} />
              </div>
            )}
          </Panel>

          {generalError && <div className='alert alert-danger mt-3'>{generalError}</div>}
        </form>
      </ModalBody>

      {/* Fuera del cuerpo que se desplaza, junto a los botones: el campo que
          falta puede quedar arriba, fuera de la vista, y sin esto al pulsar
          continuar no pasaba nada visible. Se apaga solo al completar los
          campos, porque cada cambio borra el error de su campo. */}
      {missingCount > 0 && (
        <div className='steps-missing' role='alert'>
          <AlertCircle size={16} />
          <span>
            {missingCount === 1
              ? 'Falta 1 campo obligatorio por completar. Revisa el campo marcado en rojo.'
              : `Faltan ${missingCount} campos obligatorios por completar. Revisa los campos marcados en rojo.`}
          </span>
        </div>
      )}

      {/* Atras a la izquierda, el avance en el centro y la accion principal a
          la derecha: continuar en cada paso y guardar solo en el ultimo. */}
      <ModalFooter className='steps-footer'>
        {step.id === 'archivos' ? (
          <span />
        ) : stepIndex > 0 ? (
          <button
            type='button'
            className='btn btn-outline-secondary btn-with-icon'
            onClick={() => goTo(stepIndex - 1)}
          >
            <ArrowLeft size={15} /> Anterior
          </button>
        ) : (
          <button
            type='button'
            className='btn btn-outline-secondary'
            onClick={() => onClose('terminado')}
          >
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
        {step.id === 'archivos' ? (
          <button
            key='finalizar'
            type='button'
            className='btn btn-primary'
            onClick={() => onClose('terminado')}
          >
            Finalizar
          </button>
        ) : isLastStep ? (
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
