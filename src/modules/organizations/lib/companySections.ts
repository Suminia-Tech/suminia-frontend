import type { OrganizationKind } from '../hooks/useOrganizationAdmin';

/* El id de cada panel de Mi empresa. Los enlaces del Resumen, de la campana y
   de los avisos llevan a /…/account/company/<subseccion>#<id>, y la pantalla
   se desplaza hasta ahi. */
export const SECTION = {
  electronicInvoicing: 'factura-electronica',
  info: 'informacion-empresa',
  warehouses: 'bodegas',
  documents: 'documentos-legales',
  profile: 'perfil-comercial',
  contacts: 'contactos',
  orderEmails: 'correos-ordenes',
  bank: 'cuenta-pagos',
  coverage: 'cobertura',
  buyerNature: 'naturaleza',
  buyerPayment: 'medio-de-pago',
} as const;

type SectionId = (typeof SECTION)[keyof typeof SECTION];

/* Las subsecciones de Mi empresa, cada una su pagina y su entrada en el menu
   lateral. Eran once paneles en una sola pantalla, y lo de abajo —documentos,
   cuenta— solo se encontraba bajando hasta el final.

   Se agrupan por lo que se va a hacer: los datos de la empresa, los
   documentos que se suben, las personas a quienes se escribe, y en el
   proveedor las condiciones con que vende y la cuenta donde cobra. Las rutas
   del menu, en el `_nav.ts` de cada area, tienen que coincidir con estas. */
export type CompanySection =
  | 'empresa'
  | 'documentos'
  | 'contacto'
  | 'condiciones'
  | 'logistica'
  | 'perfil';

export interface CompanySectionMeta {
  id: CompanySection;
  /** El tramo de la URL despues de /company; vacio es la propia /company. */
  segment: string;
  title: string;
  description: string;
  /* Lo que se pide en ese paso, en el progreso del registro. Fijo, este
     completo o no: antes cambiaba por el detalle de lo que faltaba, y cada
     tarjeta sonaba distinta. Lo pendiente lo dice la etiqueta de estado, y
     el detalle, el panel correspondiente. */
  progressText: string;
}

export const COMPANY_SECTIONS: Record<OrganizationKind, CompanySectionMeta[]> = {
  supplier: [
    {
      id: 'empresa',
      segment: '',
      title: 'Mi empresa',
      description: 'Información empresarial y estado de tu solicitud.',
      progressText:
        'Completa la información sobre facturación electrónica, actividad comercial y categorías de productos.',
    },
    {
      id: 'documentos',
      segment: 'documents',
      title: 'Documentos',
      description: 'Los soportes legales que Suminia revisa y la declaración de autocontrol.',
      progressText:
        'Adjunta los documentos requeridos para continuar con la validación de tu empresa.',
    },
    {
      id: 'contacto',
      segment: 'contacts',
      title: 'Contactos',
      description: 'Las personas de cada área y los correos donde recibes las órdenes de compra.',
      progressText:
        'Registra el correo de recepción de órdenes de compra y los contactos de las áreas Gerencia, Comercial, Logística, Facturación y Cartera.',
    },
    {
      id: 'condiciones',
      segment: 'terms',
      title: 'Condiciones comerciales',
      description: 'El monto mínimo de pedido, la modalidad de pago y la cuenta donde recibes tus pagos.',
      progressText:
        'Configura tus condiciones comerciales y registra la información bancaria para recibir tus pagos.',
    },
    /* Aparte de las comerciales: el pago y el envio son asuntos distintos, y
       los atienden areas distintas de la empresa. */
    {
      id: 'logistica',
      segment: 'logistics',
      title: 'Condiciones logísticas',
      description: 'Los destinos que atiendes, con el tiempo de entrega y el costo de envío de cada uno.',
      progressText:
        'Define tu cobertura de distribución, con el tiempo de entrega y el costo de envío de cada destino.',
    },
  ],
  buyer: [
    {
      id: 'empresa',
      segment: '',
      title: 'Mi empresa',
      description: 'Información empresarial y estado de tu solicitud.',
      progressText: 'Completa la información general de tu organización y su actividad.',
    },
    {
      id: 'documentos',
      segment: 'documents',
      title: 'Documentos',
      description: 'Los soportes legales que Suminia revisa para aprobar tu empresa.',
      progressText:
        'Adjunta y mantén actualizados los documentos requeridos para la validación legal de tu organización.',
    },
    {
      id: 'contacto',
      segment: 'contacts',
      title: 'Contactos',
      description: 'Las personas de tu organización con las que Suminia coordina compras, pagos y entregas.',
      progressText:
        'Completa la información de contacto de las personas con las que Suminia coordina compras, pagos y entregas.',
    },
    {
      id: 'perfil',
      segment: 'profile',
      title: 'Perfil y medio de pago',
      description: 'Quién es tu organización y con qué cuenta pagas tus pedidos.',
      progressText:
        'Define la naturaleza de tu organización y el medio de pago con el que realizarás tus compras.',
    },
  ],
};

/* En que subseccion vive cada panel con ancla. */
const SECTION_OF: Record<SectionId, CompanySection> = {
  [SECTION.electronicInvoicing]: 'empresa',
  [SECTION.info]: 'empresa',
  [SECTION.warehouses]: 'empresa',
  [SECTION.profile]: 'empresa',
  [SECTION.documents]: 'documentos',
  [SECTION.contacts]: 'contacto',
  [SECTION.orderEmails]: 'contacto',
  [SECTION.bank]: 'condiciones',
  [SECTION.coverage]: 'logistica',
  [SECTION.buyerNature]: 'perfil',
  [SECTION.buyerPayment]: 'perfil',
};

export const companyPath = (kind: OrganizationKind, section: CompanySection): string => {
  const meta = COMPANY_SECTIONS[kind].find((item) => item.id === section);
  const base = `/${kind}/account/company`;
  return meta?.segment ? `${base}/${meta.segment}` : base;
};

/* A donde lleva un panel: su pagina y su ancla. */
export const sectionHref = (kind: OrganizationKind, section: SectionId): string =>
  `${companyPath(kind, SECTION_OF[section])}#${section}`;

/* La subseccion de un ancla, o null si no es de un panel de Mi empresa. Sirve
   a los enlaces viejos, que llevaban todo a /company#<panel>. */
export const sectionOfAnchor = (anchor: string): CompanySection | null =>
  SECTION_OF[anchor as SectionId] ?? null;

/* La declaracion de autocontrol no es una subseccion de Mi empresa —tiene su
   propia pagina—, pero si un paso del registro: sin ella Suminia no aprueba. */
export const DECLARATION_STEP = {
  title: 'Declaración de autocontrol',
  progressText: 'Diligencia la declaración de autocontrol de riesgos.',
  href: (kind: OrganizationKind) => `/${kind}/account/declaration`,
};
