import type { PlaceRef, ZoneShippingCode } from '@/shared/lib/shippingTerms';

/* Contrato con el backend de Suminia (/products). Es la frontera donde de
   verdad se rompen las cosas, asi que se tipa explicitamente en vez de dejar
   `any`. */

/* Lo que el producto es ante el INVIMA, que decide lo que se le pide al
   proveedor: un medicamento se elige del maestro, un dispositivo medico adjunta
   sus soportes, y los demas declaran su registro sanitario. No es la categoria,
   que es como se navega el catalogo. */
/* Por que via es legal vender un medicamento. Un MVND no tiene registro en el
   INVIMA: entra con una autorizacion de importacion y no esta en el maestro. */
export type SanitaryRegime = 'INVIMA_REGISTRATION' | 'MVND';

export type ProductType =
  | 'MEDICAL_DEVICE'
  | 'MEDICINE'
  | 'IN_VITRO_DIAGNOSTIC'
  | 'IN_VITRO_REAGENT'
  | 'HOUSEHOLD_HYGIENE'
  | 'NO_SANITARY_AUTHORIZATION';

/* Los medicamentos estan excluidos de IVA por el articulo 424 del Estatuto
   Tributario; entre los insumos hay gravados al 19%, al 5% y excluidos, de modo
   que lo declara el proveedor. Excluido y exento son los dos cero para el
   comprador, pero solo el exento da derecho a descontar el IVA de los insumos. */
export type TaxCategory = 'EXCLUIDO' | 'EXENTO' | 'IVA_5' | 'IVA_19';

/* DRAFT es el producto que el proveedor prepara sin exponerlo. Al enviarlo
   queda PENDING_REVIEW hasta que direccion tecnica lo aprueba (ACTIVE, el que
   ve el comprador) o lo devuelve con un motivo (REJECTED). INACTIVE es el
   retirado sin perder su historico. */
export type ProductStatus = 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'REJECTED' | 'INACTIVE';

/* Los soportes de un dispositivo medico. El CCAA solo se exige a quien lo
   fabrica o lo importa. */
export type ProductDocumentType =
  | 'SANITARY_REGISTRATION'
  | 'TECHNICAL_SHEET'
  | 'CCAA'
  | 'SAFETY_DATA_SHEET'
  | 'STUDY';

/* Sin URL: viven en la parte privada del bucket y el enlace se firma al
   abrirlos, con su propia llamada. */
export interface ProductDocument {
  id: string;
  type: ProductDocumentType;
  filename: string | null;
  createdAt: string;
  /** Solo en un estudio: su nombre y su tipo. */
  title?: string | null;
  studyType?: string | null;
  /** Heredado de la ficha maestra: aprobado en el producto de otro proveedor del mismo medicamento. */
  shared?: boolean;
}

/* "A partir de esta cantidad, este precio". Por debajo del primer escalon rige
   el precio base del formato. */
export interface PriceTier {
  minQuantity: number;
  price: number;
}

export interface ProductPresentation {
  id: string;
  name: string;
  packaging: string;
  sku: string | null;
  barcode: string | null;
  /* La cantidad va aparte del envase para poder calcular el precio por unidad
     de contenido y comparar formatos entre proveedores. */
  contentQuantity: number | null;
  contentUnit: string | null;
  attributes: unknown;
  /* Nulo cuando quien pregunta no esta autorizado a verlo: el backend no lo
     manda. No es que el formato no tenga precio, es que no llega — y por eso no
     se puede sacar de la respuesta con las herramientas del navegador.

     Autorizado quiere decir con sesion y con la empresa aprobada por Suminia. */
  price: number | null;
  currency: string;
  stock: number;
  /* Lo que separa vender a empresas de vender al publico: el minimo que el
     proveedor despacha y el multiplo en que empaca. */
  minOrderQuantity: number;
  orderMultiple: number;
  /* Ordenados por cantidad, tal como los devuelve el backend. */
  priceTiers: PriceTier[];
  /* La presentacion del maestro que este formato ofrece. El CUM se lee de ahi:
     no lo teclea el proveedor. */
  catalogPresentationId: string | null;
  cum: string | null;
  ium: string | null;
  catalogDescription: string | null;
  isDefault: boolean;
}

/* --- El maestro del INVIMA --- */

export interface CatalogPrincipio {
  nombre: string;
  cantidad: string | null;
  unidad: string | null;
}

export interface CatalogMedicine {
  id: string;
  expediente: string;
  producto: string;
  titular: string | null;
  registroSanitario: string;
  fechaVencimiento: string | null;
  formaFarmaceutica: string | null;
  viasAdministracion: string[];
  atc: string | null;
  descripcionAtc: string | null;
  principiosActivos: CatalogPrincipio[];
  activo: boolean;
}

/* Una fila del buscador: sin presentaciones, que son decenas por expediente. */
/* Un registro sanitario vigente de dispositivo medico, reactivo o producto de
   higiene, del buscador del INVIMA. No se enlaza al producto: lo que trae se
   copia al formulario. */
export interface CatalogRegistration {
  id: string;
  expediente: string;
  registroSanitario: string;
  producto: string;
  marca: string | null;
  titular: string | null;
  fabricante: string | null;
  nivelRiesgo: string | null;
  productType: ProductType;
  fechaVencimiento: string | null;
}

export interface CatalogMedicineSearchResult {
  id: string;
  producto: string;
  titular: string | null;
  registroSanitario: string;
  formaFarmaceutica: string | null;
  atc: string | null;
  principiosActivos: CatalogPrincipio[];
  presentationCount: number;
}

export interface CatalogPresentation {
  id: string;
  cum: string;
  /** Identificador Unico de Medicamento. El INVIMA no lo publica para todas. */
  ium: string | null;
  /** La base de la concentracion segun el INVIMA: "VIAL", "TABLETA RECUBIERTA". */
  unidadReferencia: string | null;
  consecutivo: string;
  cantidad: number | null;
  unidad: string | null;
  descripcionComercial: string | null;
  muestraMedica: boolean;
}

export interface CatalogMedicineDetail extends CatalogMedicine {
  presentations: CatalogPresentation[];
  /* Lo que la ficha maestra de Suminia ya tiene aprobado de este medicamento y
     que hereda un producto nuevo: los soportes, y las presentaciones del INVIMA
     para las que hay imagenes. */
  shared?: {
    documentTypes: ProductDocumentType[];
    imagePresentationIds: string[];
  };
}

/* La oferta de otro proveedor para el mismo medicamento. Es lo que convierte el
   catalogo en un mercado: sin esto el comprador ve una ficha y no sabe que hay
   otras cuatro empresas vendiendo exactamente lo mismo. */
export interface MedicineOffer {
  productId: string;
  /** La oferta no dice quien la vende: se distingue por este codigo. */
  referenceCode: string;
  brand: string | null;
  fromPrice: number | null;
  /** El menor precio por unidad de medida, con su unidad: "$320 por tableta". */
  fromUnitPrice: number | null;
  unit: string | null;
  currency: string;
  presentationCount: number;
  inStock: boolean;
}

/* Debe coincidir con MAX_PRODUCT_IMAGES del backend, que es quien lo hace
   cumplir: aqui solo sirve para dibujar los huecos que faltan y no ofrecer una
   subida que va a acabar en 422. */
export const MAX_PRODUCT_IMAGES = 6;

export interface ProductImage {
  id: string;
  /* Clave del objeto en S3. La usa el backend; las pantallas pintan `url`. */
  storageKey: string;
  url: string;
  alt: string | null;
  position: number;
  isPrimary: boolean;
  /** Heredada de la ficha maestra, como ProductDocument.shared. */
  shared?: boolean;
}

export interface Product {
  id: string;
  /* El proveedor solo lo reciben su dueño y el personal de Suminia. A
     cualquier otro le llega vacio: lo vende Suminia, y el producto se
     reconoce por su codigo de referencia. */
  organizationId: string;
  organizationName: string | null;
  /** Para un comprador: el envio de su carrito al que sumaria. Clave opaca. */
  shipmentKey?: string | null;
  /** Con una sede elegida en el catalogo: el envio y la entrega a esa sede. */
  destinationShipping?: {
    city: string;
    department?: string | null;
    /** Si el proveedor entrega en esa sede. */
    available?: boolean;
    shipping: 'FREE' | 'FREE_FROM_AMOUNT' | 'PAID';
    freeShippingFrom: number | null;
    shippingCost: number | null;
    daysMin: number | null;
    daysMax: number | null;
  } | null;
  /** El codigo de Suminia, CRS-20417. */
  referenceCode: string;
  categoryId: string;
  categoryName: string | null;
  type: ProductType;
  status: ProductStatus;
  name: string;
  description: string | null;
  brand: string | null;
  manufacturer: string | null;
  /* Referencia o modelo. Otra referencia es otro producto; las presentaciones
     son las formas de vender esta. */
  reference: string | null;
  /* El identificador UDI-DI. Solo en dispositivos medicos, y opcional. */
  udiDi?: string | null;
  /* Lo declara el proveedor. Un medicamento lo lee de `catalogMedicine`. */
  sanitaryRegistration: string | null;
  isManufacturerOrImporter: boolean;
  taxCategory: TaxCategory;
  catalogMedicineId: string | null;
  /** Solo en medicamentos: registro sanitario del INVIMA o medicamento vital no disponible. */
  sanitaryRegime?: SanitaryRegime | null;
  catalogMedicine: CatalogMedicine | null;
  attributes: unknown;
  /* Cuantas ofertas hay del mismo medicamento, esta incluida. 0 en un insumo,
     que no tiene maestro por el que agruparse. */
  offerCount: number;
  presentations: ProductPresentation[];
  images: ProductImage[];
  /* Vacio para quien no es el dueño ni personal de Suminia. */
  documents: ProductDocument[];
  /* Las versiones anteriores de cada documento —lo que se reemplazo o se
     retiro—, la mas reciente primero. Solo para el dueño y el personal de
     Suminia; opcional porque un backend anterior no lo manda. */
  documentHistory?: (ProductDocument & { retiredAt: string })[];
  /* Los que cualquiera puede abrir desde la ficha: registro sanitario y ficha
     tecnica de un producto publicado. */
  publicDocuments?: ProductDocument[];
  /* Las condiciones del proveedor que se leen en la ficha sin sede elegida:
     el pedido minimo (sin IVA; null es sin minimo), la tarifa y el tiempo
     generales, y si algun destino tiene otros. Opcional: una ficha no se cae
     por un dato de apoyo. */
  supplierPolicy?: {
    minOrderValue: number | null;
    /* Null mientras el proveedor no complete sus condiciones logisticas. El
       monto de envio gratuito ya viene en precio de venta. */
    general: {
      shipping: ZoneShippingCode;
      freeShippingFrom: number | null;
      shippingCost: number | null;
      daysMin: number;
      daysMax: number;
    } | null;
    coverageKind: 'NATIONAL' | 'SPECIFIC' | null;
    variesByDestination: boolean;
    coverageExclusions: PlaceRef[];
  };
  submittedAt: string | null;
  reviewedAt: string | null;
  /* El motivo del ultimo rechazo, hasta que se vuelve a enviar. */
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}

/* Campos por los que el backend acepta ordenar (ALLOWED_SORT del repositorio).
   Pedirle cualquier otro responde 400, de modo que se tipa aqui para que la
   pantalla no pueda inventarse uno. */
export type SortField =
  | 'name'
  | 'brand'
  | 'status'
  | 'createdAt'
  | 'updatedAt'
  | 'submittedAt';

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  position: number;
  /* Lo que reune, para quien compra: "Tabletas, ampollas, soluciones
     inyectables". Opcional: un backend anterior no la manda. */
  description?: string | null;
  /* El tipo sanitario que propone a un producto nuevo. Solo una propuesta: el
     tipo es del producto y el proveedor puede elegir otro. */
  productType: ProductType;
  /* Productos publicados y de empresas habilitadas: lo que de verdad se va a
     encontrar al entrar en ella. */
  productCount: number;
}

export interface CreateCategoryRequest {
  name: string;
  /* Si no viaja, el backend lo deriva del nombre. */
  slug?: string;
  position?: number;
  description?: string;
  productType?: ProductType;
}

export type UpdateCategoryRequest = Partial<CreateCategoryRequest> & {
  state?: boolean;
};

/* --- Peticiones --- */

export interface PresentationRequest {
  /* El nombre no se envia: lo compone el backend a partir del empaque, la
     cantidad, la unidad y la variante. Pedirlo aparte era declarar dos veces el
     mismo dato, y las dos versiones se separaban al editar una sola. */
  variant?: string;
  packaging: string;
  sku?: string;
  barcode?: string;
  /* La presentacion del maestro que este formato ofrece. Obligatoria si el
     producto es un medicamento: el CUM sale de ahi, no se teclea. */
  catalogPresentationId?: string | null;
  /* Obligatorias y juntas: de ellas sale el precio por unidad, que es lo que
     hace comparable un formato con otro. El backend las exige al crear. */
  contentQuantity: number;
  contentUnit: string;
  price: number;
  currency?: string;
  stock?: number;
  minOrderQuantity?: number;
  orderMultiple?: number;
  priceTiers?: PriceTier[];
  isDefault?: boolean;
}

export interface CreateProductRequest {
  /* La clasificacion comercial. */
  categoryId: string;
  /* La sanitaria. Si no llega, el backend toma la que propone la categoria. */
  type?: ProductType;
  status?: ProductStatus;
  name: string;
  description?: string;
  brand?: string;
  manufacturer?: string;
  /* null y no ausente para vaciarlo al editar: ausente es "no lo toques". */
  reference?: string | null;
  udiDi?: string | null;
  sanitaryRegistration?: string | null;
  isManufacturerOrImporter?: boolean;
  catalogMedicineId?: string | null;
  sanitaryRegime?: SanitaryRegime;
  taxCategory?: TaxCategory;
  attributes?: Record<string, unknown>;
  /* Al menos uno: sin formatos el producto no tiene precio ni inventario, y el
     backend responde 422. */
  presentations: PresentationRequest[];
}

export type UpdateProductRequest = Partial<Omit<CreateProductRequest, 'presentations'>>;

export type UpdatePresentationRequest = Partial<PresentationRequest>;

/* --- Subida de imagenes --- */

/* Permiso temporal que devuelve el backend. Los bytes van del navegador
   directo a S3: `fields` lleva la politica firmada y debe adjuntarse al
   formulario antes del archivo. */
export type { UploadTicket } from '@/shared/api/types';

export interface ConfirmImageRequest {
  storageKey: string;
  alt?: string;
  position?: number;
}

export interface UpdateImageRequest {
  alt?: string;
  position?: number;
  isPrimary?: boolean;
}

/* --- Documentos y revision --- */

export interface ConfirmDocumentRequest {
  type: ProductDocumentType;
  storageKey: string;
  filename?: string;
  /* Solo en un estudio. */
  title?: string;
  studyType?: string;
}

export interface DocumentUrl {
  url: string;
  expiresIn: number;
}

export type ReviewDecision = 'APPROVE' | 'REJECT';

export interface ReviewProductRequest {
  decision: ReviewDecision;
  /* Obligatorio al rechazar: el proveedor necesita saber que corregir. */
  note?: string;
}

/* Lo que suma un filtro del catalogo, para el personal de Suminia. */
export interface ProductMetrics {
  products: number;
  presentations: number;
  /** Unidades en inventario: la suma del stock de las presentaciones. */
  stock: number;
  suppliers: number;
  options: { suppliers: { id: string; name: string }[] };
}

/* Las opciones del panel de filtros: cada marca y cada fabricante con cuantos
   productos publicados tiene. */
export interface CatalogFacets {
  brands: { value: string; count: number }[];
  manufacturers: { value: string; count: number }[];
}
