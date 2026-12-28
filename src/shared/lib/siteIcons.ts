/* Los iconos del sitio publico, dibujados sobre una reticula de 24 y con un
   solo trazo. Van como trazados y no como componentes porque los usan dos
   sitios distintos: `SiteIcon`, que los pinta en la pagina, y el lienzo de los
   anillos de la portada, que los dibuja con Path2D. Un icono que baja desde un
   anillo hasta su panel tiene que ser el mismo en los dos. */
export const SITE_ICONS = {
  /* Lineas del catalogo */
  supplies:
    'M14.5 3.5l6 6M17.5 6.5l-2.5 2.5M11 7l6 6-7 7H4v-6zM8.500 11.500l2 2M6.500 13.500l2 2',
  lab: 'M9 3h6M10 3v6.500L4.800 18a2 2 0 0 0 1.700 3h11a2 2 0 0 0 1.700-3L14 9.500V3M7.300 14.500h9.400',
  equipment: 'M3 12h4l2.500-6.500 4.500 13L16.500 12H21',
  cleaning: 'M9 9h6l2 4v8H7v-8zM10 9V5h5.500l2 2M10 5H7M10 16h4M12 14v4',
  furniture: 'M3 6v13M3 15.500h18V19M21 15.500V13a3 3 0 0 0-3-3h-7v5.500M7 12.500v.1',
  medicines:
    'M4.700 12.700l8-8a4.670 4.670 0 0 1 6.600 6.600l-8 8a4.670 4.670 0 0 1-6.600-6.600zM8.700 8.700l6.600 6.600',
  tag: 'M3.500 12.500V4.500a1 1 0 0 1 1-1h8L21 12l-9 9zM8 8v.1',
  /* Quienes compran */
  hospital: 'M4 21V7l8-4 8 4v14M2 21h20M12 8v6M9 11h6M10 21v-4h4v4',
  pharmacy: 'M4 10v11h16V10M2.500 10L5 4h14l2.500 6zM12 12.500v6M9 15.500h6',
  laboratory: 'M6 21h12M9 17h4M10 3h4v8h-4zM12 11v3M14 6a6.500 6.500 0 0 1 1.500 12.500',
  office:
    'M6 3H4.500v5a4.500 4.500 0 0 0 9 0V3H12M9 12.500V15a5 5 0 0 0 10 0v-2M19 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  professional:
    'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 21v-1a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v1M12 16.500v3.500M10.250 18.250h3.500',
  /* Quienes venden */
  manufacturer:
    'M3 21V10l5.500 3.500V10l5.500 3.500V4h4.500L20 21zM7.500 17.500h1M12 17.500h1M16 17.500h1',
  distributor:
    'M2 6h11.500v11H2zM13.500 10H18l4 4v3h-8.500M6.500 19.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.500 19.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  importer:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 2.700 4 5.700 4 9s-1 6.300-4 9M12 3c-3 2.700-4 5.700-4 9s1 6.300 4 9',
  /* Pasos y acciones */
  company: 'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3',
  document: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  box: 'M3 7.500L12 3l9 4.500v9L12 21l-9-4.500zM3 7.500l9 4.500 9-4.500M12 12v9',
  account: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 21v-1a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v1',
  shield: 'M12 3c2.500 2 5 2.700 8 2.800C20.200 13 18 18.500 12 21 6 18.500 3.800 13 4 5.800 7 5.700 9.500 5 12 3zM8.500 12l2.500 2.500 4.500-5',
  cart: 'M2 4h3l2.600 11.200h10.800L21 7.500H6M9 20.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20.500a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  lock: 'M7.500 10.500h9A2.500 2.500 0 0 1 19 13v5a2.500 2.500 0 0 1-2.500 2.500h-9A2.500 2.500 0 0 1 5 18v-5a2.500 2.500 0 0 1 2.500-2.500zM8 10.500V7.500a4 4 0 0 1 8 0v3',
  star: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.500 20.500L16 16',
  arrow: 'M4 12h16M14 6l6 6-6 6',
  back: 'M20 12H4M10 6l-6 6 6 6',
  chevron: 'M6 9.500l6 6 6-6',
  pin: 'M12 21.500c4.800-4.600 7.200-8.500 7.200-11.700a7.200 7.200 0 1 0-14.400 0c0 3.200 2.400 7.100 7.200 11.700zM12 12.600a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600z',
  mail: 'M3 6h18v12H3zM3.500 6.500L12 13l8.500-6.500',
  chat: 'M3.500 20.500l1.300-4.200a8.700 8.700 0 1 1 3.200 3zM8.800 8.200c-.6 2.800 3.600 7 6.600 6.700l1-1.700-2.200-1.300-1 .9c-1-.4-1.900-1.300-2.300-2.300l.9-1-1.200-2.200z',
  /* Iniciativas del ecosistema */
  circular: 'M20 12a8 8 0 1 1-2.600-5.900M20 3v4.500h-4.500',
  education: 'M2 9l10-5 10 5-10 5zM6 11.500V17c3.500 2.600 8.500 2.600 12 0v-5.500M22 9v6',
  tech: 'M8 6l-6 6 6 6M16 6l6 6-6 6M13.500 4l-3 16',
  insights: 'M4 20v-6M10 20V9M16 20v-8M21 20V4',
  /* Redes */
  linkedin:
    'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM7.500 10.500V17M7.500 7.300v.1M11.500 17v-6.500M11.500 13.500c0-3.800 5-3.800 5 0V17',
  instagram:
    'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 7v.1',
  facebook: 'M12 21.200a9.200 9.200 0 1 0 0-18.400 9.200 9.200 0 0 0 0 18.400zM12.500 21v-9.500c0-2 1-3 3-3M9.500 13h5.500',
} as const;

export type SiteIconName = keyof typeof SITE_ICONS;
