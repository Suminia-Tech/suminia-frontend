/* El contrato de las condiciones logisticas del proveedor con el backend
   (LogisticsDto y los cuerpos de /suppliers/:id/logistics/*).

   Cuatro bloques independientes: cobertura (con los grupos de destinos),
   tarifas, plazos y horario. Una regla apunta a un ambito: un municipio
   (department + city), un departamento (solo department), un grupo
   (groupId) o, con los tres nulos, a todo lo demas —la regla general—. */

export type ZoneShipping = 'FREE' | 'FREE_FROM_AMOUNT' | 'PAID';
export type CoverageKind = 'NATIONAL' | 'SPECIFIC';

export interface Place {
  department: string;
  city: string;
}

export interface Scope {
  department: string | null;
  city: string | null;
  groupId: string | null;
}

export interface GroupMember {
  department: string;
  /** Nulo: todo el departamento. */
  city: string | null;
}

export interface DestinationGroup {
  id: string;
  name: string;
  /** De Suminia: Departamentos. El proveedor le agrega o quita destinos,
      pero no lo renombra ni lo elimina. */
  isDefault: boolean;
  /** DEPARTMENTS en el de Suminia; nulo en los del proveedor. */
  defaultKey: string | null;
  members: GroupMember[];
}

/** Un grupo como se guarda: solo los propios, sin la marca. */
export type SaveDestinationGroup = Omit<DestinationGroup, 'isDefault' | 'defaultKey'>;

export interface ShippingRate extends Scope {
  shipping: ZoneShipping;
  /** Solo en FREE_FROM_AMOUNT. Subtotal a precio del proveedor, sin IVA. */
  freeShippingFrom: number | null;
  shippingCost: number | null;
}

export interface DeliveryRule extends Scope {
  /** Dias habiles; 1 y 1 es el dia habil siguiente. */
  daysMin: number;
  daysMax: number;
}

/* El horario de un dia de operacion que no sigue el general. */
export interface DayHours {
  /** 0 domingo ... 6 sabado. */
  day: number;
  openingTime: string;
  closingTime: string;
  cutoffTime: string;
}

export interface Schedule {
  /** 0 domingo ... 6 sabado. */
  operatingDays: number[];
  /** "HH:mm", en hora de Colombia. */
  openingTime: string | null;
  closingTime: string | null;
  cutoffTime: string | null;
  timezone: string;
  dispatchOnHolidays: boolean;
  /** Los dias con horario propio; el resto sigue el general. */
  dayHours: DayHours[];
  /** Si entrega los mismos dias en que procesa; si no, deliveryDays. */
  deliversOnOperatingDays: boolean;
  deliveryDays: number[];
  sameDayDelivery: boolean;
  sameDayCutoff: string | null;
  sameDayAreas: Scope[];
}

export type LogisticsBlock = 'coverage' | 'rates' | 'deliveryTimes' | 'schedule';

export interface Logistics {
  coverageKind: CoverageKind | null;
  /** La ciudad de origen / centro de distribucion: una bodega del proveedor. */
  originWarehouseId: string | null;
  coverageAreas: Scope[];
  exclusions: Place[];
  groups: DestinationGroup[];
  rates: ShippingRate[];
  deliveryRules: DeliveryRule[];
  schedule: Schedule | null;
  /** Que bloques estan completos. Con los cuatro, recibe pedidos. */
  status: Record<LogisticsBlock, boolean>;
  configured: boolean;
  updatedAt: string | null;
}

/* ===== Lo que se envia ===== */

export interface SaveCoverageRequest {
  /** Una de las bodegas del proveedor. */
  originWarehouseId: string | null;
  coverageKind: CoverageKind;
  areas: Scope[];
  exclusions: Place[];
  /** Todos: de los de Suminia el backend solo toma los destinos. */
  groups: SaveDestinationGroup[];
}

export interface RateBody {
  shipping: ZoneShipping;
  freeShippingFrom: number | null;
  shippingCost: number | null;
}

export interface SaveRatesRequest {
  general: RateBody;
  rules: (RateBody & { scope: Scope })[];
}

export interface DaysBody {
  daysMin: number;
  daysMax: number;
}

export interface SaveDeliveryTimesRequest {
  general: DaysBody;
  rules: (DaysBody & { scope: Scope })[];
}

export interface SaveScheduleRequest {
  operatingDays: number[];
  openingTime: string;
  closingTime: string;
  cutoffTime: string;
  dispatchOnHolidays: boolean;
  dayHours: DayHours[];
  deliversOnOperatingDays: boolean;
  deliveryDays: number[];
  sameDayDelivery: boolean;
  sameDayCutoff: string | null;
  sameDayAreas: Scope[];
}

export interface SimulateLogisticsRequest {
  /* Los bloques en edicion: reemplazan a los guardados solo para la
     prueba. */
  coverage?: SaveCoverageRequest;
  rates?: SaveRatesRequest;
  deliveryTimes?: SaveDeliveryTimesRequest;
  schedule?: SaveScheduleRequest;
  department: string;
  city: string;
  /** A precio del proveedor, sin IVA. */
  subtotal: number;
  /** "AAAA-MM-DDTHH:mm", hora de Colombia. */
  receivedAt: string;
}

export interface LogisticsSimulation {
  available: boolean;
  reason: string | null;
  shipping: ZoneShipping | null;
  shippingCost: number | null;
  freeShippingFrom: number | null;
  missingForFreeShipping: number | null;
  rateScope: string | null;
  deliveryScope: string | null;
  estimate: {
    processingDate: string;
    sameDay: boolean;
    daysMin: number;
    daysMax: number;
    from: string;
    to: string;
  } | null;
}
