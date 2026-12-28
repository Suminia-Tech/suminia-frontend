'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type ComponentType } from 'react';
import { Lock, Package, Search, Sliders, X } from 'react-feather';
import { Col, Row } from 'reactstrap';

import { useMounted } from '@/shared/hooks/useMounted';
import { useDeliveryLocationId, usePricesWithTax } from '@/shared/hooks/useStorePreferences';
import { extractErrorMessage } from '@/shared/lib/apiError';
import { uiPreferences } from '@/shared/lib/uiPreferences';
import { PageHeader, Pagination } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import { useGetPublicCategoriesQuery } from '../../api/productsApi';
import { useCatalogProducts } from '../../hooks/useCatalogProducts';
import { PRODUCT_TYPE_OPTIONS } from '../../lib/productTypes';
import { ProductCard, type ShipmentNoteProps } from '../common/ProductCard';
import { ProductCardSkeleton } from '../common/ProductCardSkeleton';
import {
  CatalogFilters,
  DELIVERY_TIME_OPTIONS,
  SHIPPING_TYPE_OPTIONS,
  type CatalogFilterValues,
} from './CatalogFilters';
import type { BuyableFormatProps } from './PublicProductScreen';

/* El catalogo que se ve sin haber entrado.

   Va contra /public/products, que en el backend no lleva guardas y devuelve
   solo lo publicado por empresas habilitadas. Los precios no vienen: no es que
   esta pantalla los tape, es que la respuesta no los trae.

   No espera a `hydrated` como las pantallas de dentro: no hay sesion que leer,
   y hacerlo dejaria la primera pintada en blanco para un visitante que llega
   desde una busqueda. */
const PAGE_SIZE = 24;

/* Como se ordena. Lo que mas usa quien compra: el precio y lo recien
   publicado. Por nombre por defecto, que es estable. */
const ORDENES = [
  { value: 'name-asc', label: 'Nombre (A-Z)', sort: 'name', direction: 'asc', precio: false },
  { value: 'name-desc', label: 'Nombre (Z-A)', sort: 'name', direction: 'desc', precio: false },
  { value: 'price-asc', label: 'Menor precio', sort: 'price', direction: 'asc', precio: true },
  { value: 'price-desc', label: 'Mayor precio', sort: 'price', direction: 'desc', precio: true },
  { value: 'recent', label: 'Más recientes', sort: 'createdAt', direction: 'desc', precio: false },
] as const;

export const PublicCatalogScreen = ({
  CardAction,
  CardNote,
}: {
  /* Agregar al carrito desde la tarjeta; lo pone la pagina. */
  CardAction?: ComponentType<BuyableFormatProps>;
  /* Si el producto suma al envio gratuito de un envio del carrito. */
  CardNote?: ComponentType<ShipmentNoteProps>;
} = {}) => {
  /* El aviso de precios no lo puede pintar el servidor: depende de la sesion,
     que se lee de localStorage y el servidor no ve. Hacen falta las dos
     condiciones.

     `mounted` es lo que garantiza que el primer render del navegador coincida
     con lo que mando el servidor. `hydrated` por si solo no bastaba: lo
     enciende un efecto de `AuthInitializer`, que esta arriba del arbol, y esta
     pantalla cuelga de un `<Suspense>` —lo necesita por `useSearchParams`—, de
     modo que al reanudarse ya valia `true` y React encontraba el aviso donde el
     servidor habia puesto la fila de filtros. Tiraba el trozo entero y lo
     rehacia, con un error de hidratacion en consola en cada carga.

     `hydrated` sigue haciendo falta, pero por otra razon: sin el, entre el
     montaje y la lectura de la sesion se le enseñaria el aviso de "registrate"
     a alguien que ya tiene cuenta. */
  const mounted = useMounted();
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  /* La busqueda se hace en la cabecera —un solo buscador para toda la
     tienda— y los filtros en el panel de la izquierda. Todo vive en la URL y
     se lee en cada render: una segunda busqueda desde la cabecera, el boton
     atras o un enlace compartido cambian lo que se ve.

     shipmentOf viene del resumen del carrito: lo que suma al mismo envio que un
     producto que ya esta en el. Va por un producto y no por el proveedor,
     porque el comprador no sabe quien despacha. */
  const router = useRouter();
  const params = useSearchParams();
  const search = params.get('search')?.trim() ?? '';
  const shipmentOf = params.get('shipmentOf') ?? '';
  const shipment = params.get('shipment') ?? 'envío';
  const lista = (clave: string) => (params.get(clave) ?? '').split('|').filter(Boolean);
  const valores: CatalogFilterValues = {
    categoryId: params.get('categoryId') ?? '',
    type: params.get('type') ?? '',
    brands: lista('brand'),
    manufacturers: lista('manufacturer'),
    shippingType: params.get('shippingType') ?? '',
    deliveryTime: params.get('deliveryTime') ?? '',
  };
  const orden = ORDENES.find((o) => o.value === params.get('sort')) ?? ORDENES[0];
  /* Por precio solo para quien lo ve: a los demas no les dice nada. Tras
     montar, como el aviso de precios: el servidor no ve la sesion. */
  const ordenes =
    mounted && hydrated && isAuthenticated ? ORDENES : ORDENES.filter((o) => !o.precio);
  const [panelAbierto, setPanelAbierto] = useState(false);
  /* La sede solo para quien compra a nombre de una empresa: es de ella. */
  const user = useAppSelector((state) => state.auth.user);
  const conDestino = mounted && hydrated && isAuthenticated && Boolean(user?.organizationId);

  /* Cambia unos parametros y conserva los demas. Vuelve a la primera pagina. */
  const navega = (cambios: Record<string, string>) => {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    const query = siguiente.toString();
    router.push(query ? `/catalog?${query}` : '/catalog', { scroll: false });
  };

  /* La sede se elige en la cabecera, "Entregar en": es a donde se compra, no
     un filtro que se limpie. Con ella el envio, la entrega y sus filtros se
     calculan para esa ciudad. */
  const destino = useDeliveryLocationId();
  const conIva = usePricesWithTax();

  const cambiaFiltros = (cambio: Partial<CatalogFilterValues>) => {
    const v = { ...valores, ...cambio };
    navega({
      categoryId: v.categoryId,
      type: v.type,
      /* Una marca de otra categoria o tipo ya no esta en el panel: se suelta
         para no dejar un filtro que no se puede quitar. */
      brand: cambio.categoryId !== undefined || cambio.type !== undefined ? '' : v.brands.join('|'),
      manufacturer:
        cambio.categoryId !== undefined || cambio.type !== undefined
          ? ''
          : v.manufacturers.join('|'),
      shippingType: v.shippingType,
      deliveryTime: v.deliveryTime,
    });
  };

  const limpia = () =>
    navega({
      categoryId: '',
      type: '',
      brand: '',
      manufacturer: '',
      shippingType: '',
      deliveryTime: '',
    });

  const activos =
    (valores.categoryId ? 1 : 0) +
    (valores.type ? 1 : 0) +
    (valores.shippingType ? 1 : 0) +
    (valores.deliveryTime ? 1 : 0) +
    valores.brands.length +
    valores.manufacturers.length;

  /* La pagina vuelve a la primera cuando cambia lo que se busca. */
  const filtros = params.toString();
  const [paginacion, setPaginacion] = useState({ filtros, page: 1 });
  const page = paginacion.filtros === filtros ? paginacion.page : 1;
  const setPage = (next: number) => setPaginacion({ filtros, page: next });

  const { data: categoriesData } = useGetPublicCategoriesQuery();
  const categoria = (categoriesData?.data ?? []).find((c) => c.id === valores.categoryId);

  const filter: Record<string, string> = {
    ...(valores.categoryId ? { categoryId: valores.categoryId } : {}),
    ...(valores.type ? { type: valores.type } : {}),
    ...(valores.brands.length ? { brand: valores.brands.join('|') } : {}),
    ...(valores.manufacturers.length ? { manufacturer: valores.manufacturers.join('|') } : {}),
    ...(valores.shippingType ? { shippingType: valores.shippingType } : {}),
    ...(valores.deliveryTime ? { deliveryTime: valores.deliveryTime } : {}),
    ...(destino && conDestino ? { deliveryLocationId: destino } : {}),
    ...(shipmentOf ? { shipmentOf } : {}),
  };
  const { data, isLoading, isFetching, isError, error } = useCatalogProducts({
    page,
    limit: PAGE_SIZE,
    sort: orden.sort,
    sortDirection: orden.direction,
    ...(search ? { search } : {}),
    ...(Object.keys(filter).length ? { filter } : {}),
  });

  /* Los filtros aplicados, para quitarlos de uno en uno sin volver al panel. */
  const tipoLabel = PRODUCT_TYPE_OPTIONS.find((o) => o.value === valores.type)?.label;
  const envioLabel = SHIPPING_TYPE_OPTIONS.find((o) => o.value === valores.shippingType)?.label;
  const entregaLabel = DELIVERY_TIME_OPTIONS.find((o) => o.value === valores.deliveryTime)?.label;
  const chips: { key: string; label: string; quitar: () => void }[] = [
    ...(categoria
      ? [{ key: 'cat', label: categoria.name, quitar: () => cambiaFiltros({ categoryId: '' }) }]
      : []),
    ...(tipoLabel
      ? [{ key: 'tipo', label: tipoLabel, quitar: () => cambiaFiltros({ type: '' }) }]
      : []),
    ...(envioLabel
      ? [{ key: 'envio', label: envioLabel, quitar: () => cambiaFiltros({ shippingType: '' }) }]
      : []),
    ...(entregaLabel
      ? [
          {
            key: 'entrega',
            label: `Entrega: ${entregaLabel.toLowerCase()}`,
            quitar: () => cambiaFiltros({ deliveryTime: '' }),
          },
        ]
      : []),
    ...valores.brands.map((marca) => ({
      key: `m-${marca}`,
      label: marca,
      quitar: () => cambiaFiltros({ brands: valores.brands.filter((b) => b !== marca) }),
    })),
    ...valores.manufacturers.map((fab) => ({
      key: `f-${fab}`,
      label: fab,
      quitar: () =>
        cambiaFiltros({ manufacturers: valores.manufacturers.filter((m) => m !== fab) }),
    })),
  ];

  const products = data?.data.data ?? [];
  const meta = data?.data.meta;

  return (
    <section className='section-b-space'>
      <div className='container-fluid-lg'>
        {/* El mismo encabezado que Mis pedidos y las demas pantallas del
            comprador: titulo y para que sirve. Sin la ruta "Inicio > ...": el
            menu de arriba ya dice donde se esta. */}
        <PageHeader
          title='Catálogo de productos'
          description='Encuentra y compara productos para el abastecimiento de tu institución, respaldados por proveedores verificados por Suminia.'
          action={
            /* Solo para quien ve precios. Cambia como se leen, no lo que se
               cobra: el carrito y la orden siguen discriminando el IVA. */
            mounted && hydrated && isAuthenticated ? (
              <div className='price-tax-toggle' role='group' aria-label='Visualización de precios'>
                <button
                  type='button'
                  className={conIva ? 'is-active' : ''}
                  aria-pressed={conIva}
                  onClick={() => uiPreferences.setPricesWithTax(true)}
                >
                  Con IVA
                </button>
                <button
                  type='button'
                  className={conIva ? '' : 'is-active'}
                  aria-pressed={!conIva}
                  onClick={() => uiPreferences.setPricesWithTax(false)}
                >
                  Sin IVA
                </button>
              </div>
            ) : undefined
          }
        />

        {/* Se dice por que no hay precios antes de que el visitante lo note, no
            despues: encontrarse cifras borrosas sin explicacion se lee como un
            fallo de la pagina.

            Solo a quien no ha entrado: al que ya tiene sesion y espera
            aprobacion se lo cuenta la franja de arriba, con su situacion
            concreta, y repetirlo aqui seria decirle dos veces lo mismo. */}
        {mounted && hydrated && !isAuthenticated && (
          <div className='public-price-notice'>
            <Lock size={15} />
            <span>
              Los precios son visibles para empresas registradas y aprobadas.{' '}
              <Link href='/register' scroll={false}>Registra la tuya</Link> para verlos.
            </span>
          </div>
        )}

        {/* Lo que no se elige en el panel: lo que llega del carrito o de la
            cabecera. */}
        {(shipmentOf || search) && (
          <div className='catalog-filter-notice'>
            {shipmentOf ? <Package size={15} /> : <Search size={15} />}
            <span>
              {shipmentOf
                ? `Productos que suman al ${shipment} de tu carrito para alcanzar el envío gratuito.`
                : `Resultados para «${search}».`}
            </span>
            <button
              type='button'
              className='btn btn-outline-secondary btn-sm'
              onClick={() => navega({ search: '', shipmentOf: '', shipment: '' })}
            >
              {shipmentOf ? 'Ver todos los productos' : 'Quitar búsqueda'}
            </button>
          </div>
        )}

        <div className='store-layout'>
          <aside className={`store-sidebar${panelAbierto ? ' is-open' : ''}`}>
            <CatalogFilters
              values={valores}
              onChange={cambiaFiltros}
              onClear={limpia}
              activeCount={activos}
            />
          </aside>

          <div className='store-results'>
            <div className='store-toolbar'>
              <button
                type='button'
                className='btn btn-outline-secondary btn-sm btn-with-icon store-filters-toggle'
                onClick={() => setPanelAbierto(!panelAbierto)}
                aria-expanded={panelAbierto}
              >
                <Sliders size={14} />
                Filtros{activos > 0 ? ` (${activos})` : ''}
              </button>
              <span className='store-toolbar-count font-light'>
                {meta
                  ? `${meta.totalCount} ${meta.totalCount === 1 ? 'producto' : 'productos'}`
                  : ''}
              </span>
              <label className='store-toolbar-sort' htmlFor='orden-catalogo'>
                <span className='font-light'>Ordenar por</span>
                <select
                  id='orden-catalogo'
                  className='form-control'
                  value={orden.value}
                  onChange={(event) =>
                    navega({ sort: event.target.value === ORDENES[0].value ? '' : event.target.value })
                  }
                >
                  {ordenes.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {chips.length > 0 && (
              <div className='store-chips'>
                {chips.map((chip) => (
                  <button
                    type='button'
                    key={chip.key}
                    className='store-chip'
                    onClick={chip.quitar}
                    aria-label={`Quitar el filtro ${chip.label}`}
                  >
                    {chip.label}
                    <X size={13} />
                  </button>
                ))}
                <button type='button' className='catalog-filter-more' onClick={limpia}>
                  Limpiar filtros
                </button>
              </div>
            )}

            {isLoading ? (
              <ProductCardSkeleton />
            ) : isError ? (
              <div className='alert alert-danger'>
                {extractErrorMessage(error, 'No se pudieron cargar los productos.')}
              </div>
            ) : products.length === 0 ? (
              <div className='store-empty'>
                <p className='font-light'>
                  {search
                    ? `No se encontraron productos para «${search}». Verifica la ortografía o busca por categoría.`
                    : 'No hay productos que cumplan los filtros seleccionados.'}
                </p>
                {activos > 0 && (
                  <button type='button' className='btn btn-outline-secondary btn-sm' onClick={limpia}>
                    Limpiar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className={isFetching ? 'is-refreshing' : undefined}>
                <Row className='g-3'>
                  {products.map((product) => (
                    <Col key={product.id} xs='6' md='4' xl='4' xxl='3'>
                      <ProductCard
                        product={product}
                        href={`/catalog/${product.id}`}
                        CardAction={CardAction}
                        CardNote={CardNote}
                      />
                    </Col>
                  ))}
                </Row>

                {meta && <Pagination meta={meta} onChange={setPage} label='productos' />}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PublicCatalogScreen;
