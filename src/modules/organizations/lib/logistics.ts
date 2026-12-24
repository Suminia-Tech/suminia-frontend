import { COLOMBIA } from '@/shared/lib/colombia';

import type {
  CoverageKind,
  DayHours,
  DaysBody,
  DestinationGroup,
  GroupMember,
  Logistics,
  LogisticsBlock,
  Place,
  RateBody,
  SaveCoverageRequest,
  SaveDeliveryTimesRequest,
  SaveRatesRequest,
  SaveScheduleRequest,
  Scope,
  ZoneShipping,
} from '../model/logistics.types';

/* Las condiciones logisticas mientras se editan, y su paso al contrato.

   Los montos y los dias viajan como texto en el formulario —lo que se
   escribe— y como numero al backend. El backend valida lo mismo; aqui se
   valida antes para decir el error junto al campo y no despues de enviar. */

/* ===== Los cuatro bloques ===== */

export const LOGISTICS_BLOCKS: {
  id: LogisticsBlock;
  segment: string;
  title: string;
  description: string;
}[] = [
  {
    id: 'coverage',
    segment: 'coverage',
    title: 'Cobertura de distribución',
    description: 'Define los destinos en los que realizas entregas.',
  },
  {
    id: 'rates',
    segment: 'rates',
    title: 'Tarifas de envío',
    description: 'Establece los costos de envío y las condiciones de gratuidad.',
  },
  {
    id: 'deliveryTimes',
    segment: 'delivery-times',
    title: 'Tiempos de entrega',
    description: 'Configura los tiempos estimados de entrega por zonas.',
  },
  {
    id: 'schedule',
    segment: 'schedule',
    title: 'Días y horarios de operación',
    description:
      'Define tus días operativos, horarios de procesamiento de pedidos y condiciones de entrega.',
  },
];

export const LOGISTICS_PATH = '/supplier/account/company/logistics';

/* El ancla de "Grupos de destinos" en Cobertura: "Ver grupos" baja hasta
   ella, y desde Horarios se llega con /coverage#grupos-de-destinos. */
export const GROUPS_SECTION = 'grupos-de-destinos';

export const blockPath = (block: LogisticsBlock) =>
  `${LOGISTICS_PATH}/${LOGISTICS_BLOCKS.find((b) => b.id === block)!.segment}`;

export const blockMeta = (block: LogisticsBlock) =>
  LOGISTICS_BLOCKS.find((b) => b.id === block)!;

/* ===== Ambitos ===== */

export const GENERAL_SCOPE: Scope = { department: null, city: null, groupId: null };

export type ScopeKind = 'group' | 'department' | 'city';

export const scopeKind = (scope: Scope): ScopeKind | null =>
  scope.groupId ? 'group' : scope.city ? 'city' : scope.department ? 'department' : null;

export const scopeKey = (scope: Scope) =>
  scope.groupId ? `g:${scope.groupId}` : `p:${scope.department ?? ''}|${scope.city ?? ''}`;

export const sameScope = (a: Scope, b: Scope) => scopeKey(a) === scopeKey(b);

/* "Ciudades principales", "Antioquia (todo el departamento)" o "Medellín,
   Antioquia". */
export const scopeLabel = (scope: Scope, groups: DestinationGroup[]): string => {
  if (scope.groupId) return groups.find((g) => g.id === scope.groupId)?.name ?? 'Grupo eliminado';
  if (!scope.department) return 'Todos los demás destinos';
  if (!scope.city) return `${scope.department} (todo el departamento)`;
  return scope.city === scope.department ? scope.city : `${scope.city}, ${scope.department}`;
};

/* "08:30" -> "8:30 a. m."; el mediodia, "12:00 m.", como se escribe en
   Colombia. Cadena vacia si la hora no es valida. */
export const formatHour = (hhmm: string): string => {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const sufijo = h === 12 && m === 0 ? 'm.' : h < 12 ? 'a. m.' : 'p. m.';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${sufijo}`;
};

/* Cuantos municipios abarca un grupo: un departamento cuenta los suyos. */
export const groupSize = (
  group: DestinationGroup,
  citiesOf: (department: string) => readonly string[],
) =>
  group.members.reduce(
    (total, m) => total + (m.city ? 1 : citiesOf(m.department).length),
    0,
  );

export const memberLabel = (member: { department: string; city: string | null }) =>
  member.city
    ? member.city === member.department
      ? member.city
      : `${member.city} (${member.department})`
    : `${member.department} (todo el departamento)`;

export const newGroupId = () => crypto.randomUUID();

/* ===== Cobertura ===== */

export interface CoverageForm {
  originWarehouseId: string;
  coverageKind: CoverageKind | '';
  areas: Scope[];
  exclusions: Place[];
  groups: DestinationGroup[];
}

/* Los grupos llegan del backend con los de Suminia primero. */
export const toCoverageForm = (l: Logistics | null | undefined): CoverageForm => ({
  originWarehouseId: l?.originWarehouseId ?? '',
  coverageKind: l?.coverageKind ?? '',
  /* Sin destinos guardados, la cobertura arranca con el grupo de Suminia. */
  areas: l?.coverageAreas.length
    ? l.coverageAreas
    : (l?.groups ?? [])
        .filter((g) => g.isDefault)
        .map((g) => ({ department: null, city: null, groupId: g.id })),
  exclusions: l?.exclusions ?? [],
  groups: l?.groups ?? [],
});

export const toCoverageRequest = (f: CoverageForm): SaveCoverageRequest => ({
  originWarehouseId: f.originWarehouseId || null,
  coverageKind: f.coverageKind as CoverageKind,
  areas: f.coverageKind === 'SPECIFIC' ? f.areas : [],
  exclusions: f.exclusions,
  groups: f.groups.map((g) => ({ id: g.id, name: g.name.trim(), members: g.members })),
});

/* Cuantos municipios recibe de verdad: los cubiertos menos los excluidos. Un
   departamento —como destino, como miembro de un grupo o como exclusion—
   cuenta todos los suyos. Nulo mientras no se ha elegido el tipo de
   cobertura. */
export const effectiveCoverage = (f: CoverageForm): number | null => {
  if (!f.coverageKind) return null;
  const clave = (department: string, city: string) => `${department}|${city}`;
  const cubiertos = new Set<string>();
  const sumar = (department: string, city: string | null) => {
    const municipios = city
      ? [city]
      : (COLOMBIA.find((d) => d.department === department)?.cities ?? []);
    for (const municipio of municipios) cubiertos.add(clave(department, municipio));
  };

  if (f.coverageKind === 'NATIONAL') {
    for (const d of COLOMBIA) for (const c of d.cities) cubiertos.add(clave(d.department, c));
  } else {
    for (const area of f.areas) {
      if (area.groupId) {
        const grupo = f.groups.find((g) => g.id === area.groupId);
        for (const m of grupo?.members ?? []) sumar(m.department, m.city);
      } else if (area.department) {
        sumar(area.department, area.city);
      }
    }
  }

  for (const excluido of f.exclusions) {
    if (excluido.city) cubiertos.delete(clave(excluido.department, excluido.city));
    else for (const key of [...cubiertos]) if (key.startsWith(`${excluido.department}|`)) cubiertos.delete(key);
  }
  return cubiertos.size;
};

export interface CoverageErrors {
  origin: string | null;
  form: string | null;
  groups: Record<string, string>;
}

/* El origen se exige cuando hay bodegas entre las que elegir. */
export const coverageErrors = (f: CoverageForm, hasWarehouses = false): CoverageErrors => {
  const groups: Record<string, string> = {};
  const nombres = new Set<string>();
  for (const g of f.groups) {
    const nombre = g.name.trim().toLowerCase();
    if (!nombre) groups[g.id] = 'Indica el nombre del grupo.';
    else if (nombres.has(nombre)) groups[g.id] = 'Ya existe un grupo con este nombre.';
    else if (g.members.length === 0) groups[g.id] = 'Completa el nombre y los destinos de cada grupo.';
    nombres.add(nombre);
  }
  const form =
    f.coverageKind === ''
      ? 'Indica dónde realizas entregas.'
      : f.coverageKind === 'SPECIFIC' && f.areas.length === 0
        ? 'Selecciona por lo menos un destino de entrega.'
        : null;
  const origin =
    hasWarehouses && !f.originWarehouseId
      ? 'Elige la ciudad de origen o el centro de distribución.'
      : null;
  return { origin, form, groups };
};

/* ===== Tarifas ===== */

export interface RateValues {
  shipping: ZoneShipping | '';
  freeShippingFrom: string;
  shippingCost: string;
}

export interface RateRuleValues extends RateValues {
  /* Para la key de React: una regla nueva aun no tiene ambito. */
  key: string;
  scope: Scope;
}

export interface RatesForm {
  general: RateValues;
  rules: RateRuleValues[];
}

/* Una tarifa nueva arranca como la del prototipo: siempre gratuita. */
export const RATE_OPTIONS: { value: ZoneShipping; label: string }[] = [
  { value: 'FREE', label: 'Envío gratuito' },
  { value: 'FREE_FROM_AMOUNT', label: 'Envío gratuito desde un monto mínimo' },
  { value: 'PAID', label: 'Envío con tarifa fija' },
];

const texto = (n: number | null | undefined) => (n == null ? '' : String(Math.round(n)));
const numero = (s: string) => (s.trim() === '' ? null : Number(s));

const toRateValues = (r: RateBody | undefined): RateValues => ({
  shipping: r?.shipping ?? '',
  freeShippingFrom: texto(r?.freeShippingFrom),
  shippingCost: texto(r?.shippingCost),
});

let contador = 0;
export const newKey = () => `n${(contador += 1)}`;

export const emptyRateRule = (): RateRuleValues => ({
  key: newKey(),
  scope: GENERAL_SCOPE,
  shipping: 'FREE',
  freeShippingFrom: '',
  shippingCost: '',
});

const esGeneral = (s: Scope) => !s.department && !s.city && !s.groupId;

export const toRatesForm = (l: Logistics | null | undefined): RatesForm => ({
  general: toRateValues(l?.rates.find(esGeneral)),
  rules: (l?.rates ?? [])
    .filter((r) => !esGeneral(r))
    .map((r) => ({
      ...toRateValues(r),
      key: newKey(),
      scope: { department: r.department, city: r.city, groupId: r.groupId },
    })),
});

const toRateBody = (r: RateValues): RateBody => ({
  shipping: r.shipping as ZoneShipping,
  freeShippingFrom: r.shipping === 'FREE_FROM_AMOUNT' ? numero(r.freeShippingFrom) : null,
  shippingCost: r.shipping === 'FREE' ? null : numero(r.shippingCost),
});

export const toRatesRequest = (f: RatesForm): SaveRatesRequest => ({
  general: toRateBody(f.general),
  rules: f.rules.map((r) => ({ scope: r.scope, ...toRateBody(r) })),
});

const positivo = (s: string) => s.trim() !== '' && Number(s) > 0;

export const rateError = (r: RateValues): string | null => {
  if (r.shipping === '') return 'Elige la modalidad de envío.';
  if (r.shipping === 'FREE_FROM_AMOUNT' && !positivo(r.freeShippingFrom)) {
    return 'Indica el monto desde el que el envío es gratuito, mayor que cero.';
  }
  if (r.shipping !== 'FREE' && !positivo(r.shippingCost)) {
    return 'Indica la tarifa de envío, mayor que cero.';
  }
  return null;
};

/* Lo que falta o sobra en cada regla, por key; y en la general. */
export const ruleScopeErrors = <T extends { key: string; scope: Scope }>(
  rules: T[],
  groups: DestinationGroup[],
): Record<string, string> => {
  const errores: Record<string, string> = {};
  const vistos = new Set<string>();
  for (const rule of rules) {
    if (esGeneral(rule.scope)) {
      errores[rule.key] = 'Elige el destino o grupo de la regla.';
      continue;
    }
    if (rule.scope.groupId && !groups.some((g) => g.id === rule.scope.groupId)) {
      errores[rule.key] = 'El grupo de esta regla ya no existe. Elige otro destino.';
      continue;
    }
    const key = scopeKey(rule.scope);
    if (vistos.has(key)) errores[rule.key] = 'Este destino ya tiene una regla.';
    vistos.add(key);
  }
  return errores;
};

export const ratesErrors = (f: RatesForm, groups: DestinationGroup[]) => {
  const reglas = ruleScopeErrors(f.rules, groups);
  for (const r of f.rules) {
    const error = rateError(r);
    if (error && !reglas[r.key]) reglas[r.key] = error;
  }
  return { general: rateError(f.general), rules: reglas };
};

/* ===== Plazos ===== */

/* SAME_DAY se guarda como 0 a 0 dias: el mismo dia en los destinos y antes
   de la hora limite de Horarios, y el dia habil siguiente fuera de ellos. */
export type DaysKind = 'SAME_DAY' | 'NEXT_DAY' | 'RANGE';

export interface DaysValues {
  kind: DaysKind | '';
  daysMin: string;
  daysMax: string;
}

export interface DaysRuleValues extends DaysValues {
  key: string;
  scope: Scope;
}

export interface DeliveryTimesForm {
  general: DaysValues;
  rules: DaysRuleValues[];
}

export const DAYS_OPTIONS: { value: DaysKind; label: string }[] = [
  { value: 'SAME_DAY', label: 'Mismo día (sujeto a horario)' },
  { value: 'NEXT_DAY', label: 'Día hábil siguiente' },
  { value: 'RANGE', label: 'Intervalo de días hábiles' },
];

const toDaysValues = (d: DaysBody | undefined): DaysValues =>
  !d
    ? { kind: '', daysMin: '', daysMax: '' }
    : d.daysMax === 0
      ? { kind: 'SAME_DAY', daysMin: '0', daysMax: '0' }
      : d.daysMin === 1 && d.daysMax === 1
      ? { kind: 'NEXT_DAY', daysMin: '1', daysMax: '1' }
      : { kind: 'RANGE', daysMin: String(d.daysMin), daysMax: String(d.daysMax) };

export const emptyDaysRule = (): DaysRuleValues => ({
  key: newKey(),
  scope: GENERAL_SCOPE,
  kind: 'RANGE',
  daysMin: '1',
  daysMax: '2',
});

export const toDeliveryTimesForm = (l: Logistics | null | undefined): DeliveryTimesForm => ({
  general: toDaysValues(l?.deliveryRules.find(esGeneral)),
  rules: (l?.deliveryRules ?? [])
    .filter((r) => !esGeneral(r))
    .map((r) => ({
      ...toDaysValues(r),
      key: newKey(),
      scope: { department: r.department, city: r.city, groupId: r.groupId },
    })),
});

const toDaysBody = (d: DaysValues): DaysBody =>
  d.kind === 'SAME_DAY'
    ? { daysMin: 0, daysMax: 0 }
    : d.kind === 'NEXT_DAY'
    ? { daysMin: 1, daysMax: 1 }
    : { daysMin: Number(d.daysMin), daysMax: Number(d.daysMax) };

export const toDeliveryTimesRequest = (f: DeliveryTimesForm): SaveDeliveryTimesRequest => ({
  general: toDaysBody(f.general),
  rules: f.rules.map((r) => ({ scope: r.scope, ...toDaysBody(r) })),
});

const entero = (s: string) => /^\d+$/.test(s.trim()) && Number(s) >= 1 && Number(s) <= 90;

export const daysError = (d: DaysValues): string | null => {
  if (d.kind === '') return 'Elige el tiempo de entrega.';
  if (d.kind !== 'RANGE') return null;
  if (!entero(d.daysMin) || !entero(d.daysMax)) {
    return 'Indica los días hábiles como números enteros entre 1 y 90.';
  }
  if (Number(d.daysMin) > Number(d.daysMax)) {
    return 'El número de días inicial no puede superar el final.';
  }
  return null;
};

export const deliveryTimesErrors = (f: DeliveryTimesForm, groups: DestinationGroup[]) => {
  const reglas = ruleScopeErrors(f.rules, groups);
  for (const r of f.rules) {
    const error = daysError(r);
    if (error && !reglas[r.key]) reglas[r.key] = error;
  }
  return { general: daysError(f.general), rules: reglas };
};

/* "1 a 2 días hábiles", "Día hábil siguiente". */
export const describeDays = (min: number, max: number) =>
  max === 0
    ? 'Mismo día (sujeto a horario)'
    : min === 1 && max === 1
    ? 'Día hábil siguiente'
    : min === max
      ? `${min} ${min === 1 ? 'día hábil' : 'días hábiles'}`
      : `${min} a ${max} días hábiles`;

/* ===== Horario ===== */

export const WEEKDAYS: { value: number; short: string; long: string }[] = [
  { value: 1, short: 'Lun', long: 'lunes' },
  { value: 2, short: 'Mar', long: 'martes' },
  { value: 3, short: 'Mié', long: 'miércoles' },
  { value: 4, short: 'Jue', long: 'jueves' },
  { value: 5, short: 'Vie', long: 'viernes' },
  { value: 6, short: 'Sáb', long: 'sábado' },
  { value: 0, short: 'Dom', long: 'domingo' },
];

export interface ScheduleForm {
  operatingDays: number[];
  openingTime: string;
  closingTime: string;
  cutoffTime: string;
  dispatchOnHolidays: boolean;
  /** "Configurar horarios diferentes según el día". */
  differentHours: boolean;
  /** Los horarios editados por dia; un dia sin entrada sigue el general. */
  dayHours: DayHours[];
  deliversOnOperatingDays: boolean;
  deliveryDays: number[];
  sameDayDelivery: boolean;
  sameDayCutoff: string;
  sameDayAreas: Scope[];
}

/* El horario de ese dia: el suyo o, si no lo tiene, el general. */
export const hoursOfDay = (f: ScheduleForm, day: number): DayHours =>
  f.dayHours.find((h) => h.day === day) ?? {
    day,
    openingTime: f.openingTime,
    closingTime: f.closingTime,
    cutoffTime: f.cutoffTime,
  };

/* Los dias de operacion en el orden de la semana, de lunes a domingo. */
export const operatingDaysInOrder = (f: ScheduleForm) =>
  WEEKDAYS.filter((d) => f.operatingDays.includes(d.value));

export const toScheduleForm = (l: Logistics | null | undefined): ScheduleForm => {
  const s = l?.schedule;
  return {
    operatingDays: s?.operatingDays ?? [],
    openingTime: s?.openingTime ?? '',
    closingTime: s?.closingTime ?? '',
    cutoffTime: s?.cutoffTime ?? '',
    dispatchOnHolidays: s?.dispatchOnHolidays ?? false,
    differentHours: (s?.dayHours ?? []).length > 0,
    dayHours: s?.dayHours ?? [],
    deliversOnOperatingDays: s?.deliversOnOperatingDays ?? true,
    deliveryDays: s?.deliveryDays ?? [],
    sameDayDelivery: s?.sameDayDelivery ?? false,
    sameDayCutoff: s?.sameDayCutoff ?? '',
    sameDayAreas: s?.sameDayAreas ?? [],
  };
};

export const toScheduleRequest = (f: ScheduleForm): SaveScheduleRequest => ({
  operatingDays: [...f.operatingDays].sort((a, b) => a - b),
  openingTime: f.openingTime,
  closingTime: f.closingTime,
  cutoffTime: f.cutoffTime,
  dispatchOnHolidays: f.dispatchOnHolidays,
  /* El backend descarta los dias iguales al general. */
  dayHours: f.differentHours
    ? f.operatingDays.map((day) => hoursOfDay(f, day))
    : [],
  deliversOnOperatingDays: f.deliversOnOperatingDays,
  deliveryDays: f.deliversOnOperatingDays ? [] : [...f.deliveryDays].sort((a, b) => a - b),
  sameDayDelivery: f.sameDayDelivery,
  sameDayCutoff: f.sameDayDelivery ? f.sameDayCutoff || null : null,
  sameDayAreas: f.sameDayDelivery ? f.sameDayAreas : [],
});

export type ScheduleField =
  | 'operatingDays'
  | 'openingTime'
  | 'closingTime'
  | 'cutoffTime'
  | 'dayHours'
  | 'deliveryDays'
  | 'sameDayAreas'
  | 'sameDayCutoff';

export const scheduleErrors = (f: ScheduleForm): Partial<Record<ScheduleField, string>> => {
  const e: Partial<Record<ScheduleField, string>> = {};
  if (f.operatingDays.length === 0) e.operatingDays = 'Selecciona por lo menos un día de operación.';
  if (!f.openingTime) e.openingTime = 'Indica la hora de inicio.';
  if (!f.closingTime) e.closingTime = 'Indica la hora de cierre.';
  else if (f.openingTime && f.closingTime <= f.openingTime) {
    e.closingTime = 'La hora de cierre debe ser posterior a la de inicio.';
  }
  if (!f.cutoffTime) e.cutoffTime = 'Indica la hora límite para procesar pedidos.';
  else if (
    f.openingTime &&
    f.closingTime &&
    (f.cutoffTime < f.openingTime || f.cutoffTime > f.closingTime)
  ) {
    e.cutoffTime = 'La hora límite debe estar dentro del horario de operación.';
  }
  if (f.differentHours) {
    for (const d of operatingDaysInOrder(f)) {
      const h = hoursOfDay(f, d.value);
      if (!h.openingTime || !h.closingTime || !h.cutoffTime) {
        e.dayHours = `Completa el horario del ${d.long}.`;
      } else if (h.closingTime <= h.openingTime) {
        e.dayHours = `El ${d.long}, la hora de cierre debe ser posterior a la de inicio.`;
      } else if (h.cutoffTime < h.openingTime || h.cutoffTime > h.closingTime) {
        e.dayHours = `El ${d.long}, la hora límite debe estar dentro del horario de operación.`;
      }
      if (e.dayHours) break;
    }
  }
  if (!f.deliversOnOperatingDays && f.deliveryDays.length === 0) {
    e.deliveryDays = 'Selecciona por lo menos un día de entrega.';
  }
  if (f.sameDayDelivery) {
    if (f.sameDayAreas.length === 0) {
      e.sameDayAreas = 'Selecciona los destinos con entrega el mismo día.';
    }
    if (!f.sameDayCutoff) {
      e.sameDayCutoff = 'Selecciona la hora límite para entregas el mismo día.';
    } else if (
      (f.openingTime && f.sameDayCutoff < f.openingTime) ||
      (f.cutoffTime && f.sameDayCutoff > f.cutoffTime)
    ) {
      e.sameDayCutoff =
        'Debe estar entre la hora de inicio y la hora límite para procesar pedidos.';
    }
  }
  return e;
};

/* ===== Comparar para saber si hay cambios sin guardar ===== */

/* Sin las keys de React, que cambian en cada conversion. */
export const sameValues = (a: unknown, b: unknown) =>
  JSON.stringify(a, (k, v) => (k === 'key' ? undefined : v)) ===
  JSON.stringify(b, (k, v) => (k === 'key' ? undefined : v));
