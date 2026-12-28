import { SITE_ICONS, type SiteIconName } from '../lib/siteIcons';

/* Un icono del sitio publico. Decorativo: el nombre accesible lo pone siempre
   el texto o el `aria-label` del control que lo contiene. */
export const SiteIcon = ({ name, className }: { name: SiteIconName; className?: string }) => (
  <svg
    className={className ? `site-icon ${className}` : 'site-icon'}
    viewBox='0 0 24 24'
    aria-hidden='true'
    focusable='false'
  >
    <path d={SITE_ICONS[name]} />
  </svg>
);

export default SiteIcon;
