/* Los indicadores comerciales de Suminia. Ventas es el valor de los pedidos
   que siguen en pie, con IVA y envio: lo que pasa por la plataforma. */

export interface InsightsMonth {
  /** "2026-11". */
  month: string;
  sales: number;
  orders: number;
  commission: number;
  buyers: number;
  newBuyers: number;
}

export interface RankRow {
  id: string;
  name: string;
  sales: number;
  orders: number;
  units?: number;
}

export interface Comparison {
  current: number;
  previous: number;
}

export interface Insights {
  months: InsightsMonth[];
  kpis: {
    sales: Comparison;
    orders: Comparison;
    averageTicket: Comparison;
    commission: Comparison;
    activeBuyers: Comparison;
    activeSuppliers: Comparison;
    cancellationRate: number;
    repeatRate: number;
    quoteConversion: number | null;
    paymentVerificationHours: number | null;
    deliveryDays: number | null;
  };
  topBuyers: RankRow[];
  topSuppliers: RankRow[];
  topProducts: RankRow[];
  categories: RankRow[];
  cities: RankRow[];
  buyerTypes: RankRow[];
  companies: {
    buyers: { active: number; pending: number };
    suppliers: { active: number; pending: number };
  };
  periodMonths: number;
}

/* El centro de gestion: lo que espera a alguien en Suminia, por tipo. El
   contrato de GET /insights/tasks. */
export type TaskKind =
  | 'claims'
  | 'toConfirm'
  | 'lateDispatch'
  | 'payments'
  | 'suppliers'
  | 'buyers'
  | 'products'
  | 'documents';

export interface TaskItem {
  kind: TaskKind;
  title: string;
  detail: string;
  href: string;
  priority: 'HIGH' | 'MEDIUM';
  since: string;
}

export interface TaskGroup {
  kind: TaskKind;
  count: number;
  items: TaskItem[];
}

export interface Tasks {
  groups: TaskGroup[];
  priority: TaskItem[];
}

/* El historial de actividad: el contrato de GET /insights/activity. */
export type ActivityCategory = 'orders' | 'companies' | 'documents' | 'products' | 'finance';

export interface ActivityItem {
  id: string;
  category: ActivityCategory;
  action: string;
  subject: string;
  actor: string | null;
  actorSide: string;
  at: string;
  href: string | null;
}

export interface Activity {
  items: ActivityItem[];
  nextBefore: string | null;
}

export interface ActivityQuery {
  category?: ActivityCategory;
  from?: string;
  to?: string;
  search?: string;
  /* La pagina: lo anterior a esta fecha. Sin ella, lo mas reciente. */
  before?: string;
}
