'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown, ChevronsLeft, ChevronsRight, X } from 'react-feather';

import { CommonPath } from '@/_template/Constant';
import { hasPermission } from '@/shared/lib/permissions';
import { useAppSelector } from '@/store/hooks';

import type { SidebarGroup } from './sidebar.types';

/* Panel de navegacion del area. Fijo en escritorio, cajon deslizante en movil.

   La entrada activa se decide por prefijo salvo cuando otra entrada del mismo
   grupo es mas especifica: /supplier/account/company empieza por
   /supplier/account, y sin esa comprobacion "Resumen" quedaria encendido a la
   vez que "Mi empresa". */

interface AreaSidebarProps {
  groups: SidebarGroup[];
  homeHref: string;
  isOpen: boolean;
  /** Contraido a solo iconos. En movil no aplica: alli el panel es un cajon. */
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapsed: () => void;
}

const AreaSidebar = ({
  groups,
  homeHref,
  isOpen,
  isCollapsed,
  onClose,
  onToggleCollapsed,
}: AreaSidebarProps) => {
  const pathname = usePathname();
  const user = useAppSelector((state) => state.auth.user);
  /* Lo que el usuario abrio o cerro a mano. Sin entrada, un grupo esta abierto
     mientras se esta dentro de el. */
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  /* Los grupos que el usuario abrio o cerro a mano. Se pueden tener varios
     abiertos a la vez; sin eleccion, manda defaultOpen del grupo o que la
     pantalla actual este dentro. */
  const [toggledGroups, setToggledGroups] = useState<Record<string, boolean>>({});

  const allHrefs = groups.flatMap((group) =>
    group.items.flatMap((item) => [item.href, ...(item.matches ?? [])]),
  );

  const isActive = (href: string): boolean => {
    if (pathname === href) return true;
    if (!pathname.startsWith(`${href}/`)) return false;

    /* Hay una entrada mas concreta para esta misma ruta: que se encienda ella. */
    return !allHrefs.some(
      (other) => other !== href && other.length > href.length && pathname.startsWith(other),
    );
  };

  const itemActive = (item: SidebarGroup['items'][number]) =>
    isActive(item.href) || (item.matches ?? []).some(isActive);
  const activeGroup = groups.find((group) => group.items.some(itemActive))?.label ?? null;

  return (
    <>
      {/* Velo del cajon en movil. */}
      <div
        className={`area-sidebar-veil${isOpen ? ' is-open' : ''}`}
        onClick={onClose}
        role='presentation'
      />

      <aside className={`area-sidebar${isOpen ? ' is-open' : ''}`}>
        <div className='area-sidebar-brand'>
          <Link href={homeHref} className='area-sidebar-logo'>
            {/* El simbolo va siempre; el nombre, solo desplegado. Antes el
                panel abierto mostraba solo la palabra "Suminia" en negro, y se
                leia como un titulo y no como la marca. Contraido se queda el
                simbolo solo: el logotipo completo no cabe en 68px y encogerlo
                lo dejaria ilegible.

                El logotipo se pinta a su tamaño real, 87x18: es lo unico que
                lo deja nitido, porque ampliarlo aunque sea un tercio ya se nota
                en un archivo tan pequeño.

                unoptimized porque el optimizador de Next lo reencoda a calidad
                75 —de 912 bytes a 547— y en un logo con texto de 87px de ancho
                eso deja artefactos. No hay nada que optimizar en un archivo que
                ya pesa menos que la peticion. */}
            <Image
              src='/assets/images/favicon/icon-192.png'
              width={26}
              height={26}
              alt={isCollapsed ? 'Suminia' : ''}
              priority
            />
            {!isCollapsed && (
              <Image
                src={`${CommonPath}/logo.png`}
                width={87}
                height={18}
                alt='Suminia'
                unoptimized
                priority
              />
            )}
          </Link>

          <button
            type='button'
            className='area-sidebar-collapse'
            onClick={onToggleCollapsed}
            title={isCollapsed ? 'Expandir menú' : 'Contraer menú'}
            aria-label={isCollapsed ? 'Expandir menú' : 'Contraer menú'}
          >
            {isCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>

          <button
            type='button'
            className='area-sidebar-close'
            onClick={onClose}
            aria-label='Cerrar menú'
          >
            <X size={18} />
          </button>
        </div>

        <nav className='area-sidebar-nav'>
          {groups.map((group) => {
            const visible = group.items.filter(
              (item) => !item.permission || hasPermission(user, item.permission),
            );

            if (visible.length === 0) return null;

            /* El grupo de la pantalla actual se marca aunque este cerrado:
               dice donde se esta sin tener que abrirlo. */
            const hasActive = group.label === activeGroup;
            /* Contraido no hay grupos que abrir: se ven todos los iconos,
               separados por la linea que reemplaza al titulo. */
            const open =
              isCollapsed ||
              (toggledGroups[group.label] ?? (group.defaultOpen === true || hasActive));
            const GroupIcon = group.icon;

            return (
              <div className={`area-sidebar-group${open ? ' is-open' : ''}`} key={group.label}>
                {isCollapsed ? (
                  <span className='area-sidebar-group-label'>{group.label}</span>
                ) : (
                  <button
                    type='button'
                    className={`area-sidebar-group-toggle${hasActive ? ' has-active' : ''}`}
                    aria-expanded={open}
                    onClick={() =>
                      setToggledGroups((current) => ({ ...current, [group.label]: !open }))
                    }
                  >
                    <GroupIcon size={19} />
                    <span>{group.label}</span>
                    <ChevronDown size={16} className='area-sidebar-chevron' />
                  </button>
                )}
                {/* La lista siempre esta en el DOM, para animar la altura;
                    cerrada es inert, y el teclado no entra en ella. */}
                <div className='area-sidebar-group-body' inert={!open}>
                  <ul>
                    {visible.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.href) || (item.matches ?? []).some(isActive);
                      const children = (item.children ?? []).filter(
                        (child) => !child.permission || hasPermission(user, child.permission),
                      );

                      /* Una entrada con subsecciones es un grupo que se abre y
                       se cierra, con la flecha que lo dice: si solo se
                       desplegara al entrar, nada avisaria de que las tiene.
                       Contraido sigue siendo un enlace: no hay sitio para las
                       subsecciones, y la entrada lleva a la primera. */
                      if (children.length > 0 && !isCollapsed) {
                        const open = toggled[item.href] ?? active;
                        return (
                          <li key={item.href}>
                            <button
                              type='button'
                              className={`area-sidebar-parent${active ? ' is-open' : ''}`}
                              aria-expanded={open}
                              onClick={() =>
                                setToggled((current) => ({
                                  ...current,
                                  [item.href]: !open,
                                }))
                              }
                            >
                              <Icon size={19} />
                              <span>{item.label}</span>
                              <ChevronDown size={16} className='area-sidebar-chevron' />
                            </button>
                            {open && (
                              <ul className='area-sidebar-sub'>
                                {children.map((child) => (
                                  <li key={child.href}>
                                    <Link
                                      href={child.href}
                                      onClick={onClose}
                                      className={pathname === child.href ? 'is-active' : undefined}
                                      aria-current={pathname === child.href ? 'page' : undefined}
                                    >
                                      {child.label}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        );
                      }

                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={onClose}
                            /* El title solo hace falta contraido, que es cuando el
                             icono viaja sin su etiqueta. */
                            title={isCollapsed ? item.label : undefined}
                            className={active ? 'is-active' : undefined}
                          >
                            <Icon size={19} />
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

export default AreaSidebar;
