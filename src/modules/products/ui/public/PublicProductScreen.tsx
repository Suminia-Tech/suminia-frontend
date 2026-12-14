'use client';

import Link from 'next/link';
import { useState, type ComponentType } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Package,
  Percent,
  ShieldOff,
  ShoppingBag,
  Truck, Send } from 'react-feather';
import { Col, Row, Table } from 'reactstrap';

import { useMounted } from '@/shared/hooks/useMounted';
import { extractErrorMessage } from '@/shared/lib/apiError';
import {
  describeDeliveryDays,
  describeExclusions,
  describeLegacyShipping,
  describeZone,
  describeZoneShipping,
  formatPesos,
} from '@/shared/lib/shippingTerms';
import { Breadcrumbs } from '@/shared/ui';
import { useAppSelector } from '@/store/hooks';

import { useGetMedicineOffersQuery } from '../../api/productsApi';
import { useCatalogProduct } from '../../hooks/useCatalogProducts';
import { humanizeAttributeKey, toDisplayPairs } from '../../lib/attributes';
import { formatPrice, unitPriceText } from '../../lib/productLabels';
import { normalizeUnit } from '../../lib/units';
import type { Product } from '../../model/product.types';
import { cantidadConUnidad } from '../../lib/presentationName';
import { priceWithTax, taxConditionLabel, taxLabel, taxRate } from '../../lib/tax';
import { Price } from '../common/Price';
import { ImageLightbox } from '../common/ImageLightbox';
import { ProductActions } from './ProductActions';
import { ProductDocumentsSection } from './ProductDocumentsSection';
import { RelatedProducts } from './RelatedProducts';

/* La ficha que se ve sin haber entrado.

   Enseña todo lo que describe al producto —composicion, registro del INVIMA,
   formatos, contenido— y no enseña el precio, que es lo unico reservado. Esa
   es la idea: que se pueda comprobar que Suminia tiene lo que se busca antes
   de registrarse, y que para saber cuanto cuesta haga falta hacerlo.

   No hay lista de otros proveedores: ese endpoint pide sesion, y sin precios
   tampoco habria nada que comparar. */
/* La compra la pone el modulo del carrito, que products no puede importar: un
   modulo nunca importa otro. Entra como componente desde la pagina, que si
   puede ver los dos, y el tipo se describe con datos sueltos para que ninguno
   de los dos lados tenga que conocer los tipos del otro. */
export interface BuyableFormatProps {
  /* El nombre del producto, para decir que se añadio: "Guantes de nitrilo
     Talla L · Caja x 100 añadido a tu carrito". */
  productName: string;
  formats: {
    presentationId: string;
    name: string;
    packaging: string;
    price: number | null;
    currency: string;
    minOrderQuantity: number;
    orderMultiple: number;
    stock: number;
    priceTiers: { minQuantity: number; price: number }[];
  }[];
}

interface PublicProductScreenProps {
  productId: string;
  BuyBox?: ComponentType<BuyableFormatProps>;
}

/* El tiempo en palabras: "mismo día", "3 días hábiles" o "2 a 5 días
   hábiles". Los dos en 0 son el mismo dia, como los guarda el proveedor. */
const tiempo = (min: number, max: number): string =>
  max === 0
    ? 'el mismo día'
    : min === max
      ? `${min} ${min === 1 ? 'día hábil' : 'días hábiles'}`
      : `${min} a ${max} días hábiles`;

/* "Entrega en 2 a 5 días hábiles", o null si el proveedor no lo ha dicho. */
const plazoDeEntrega = (min: number | null, max: number | null): string | null => {
  if (min === null || max === null) return null;
  return max === 0 ? 'Entrega el mismo día' : `Entrega en ${tiempo(min, max)}`;
};

export const PublicProductScreen = ({
  productId,
  BuyBox,
}: PublicProductScreenProps) => {
  const [activeImage, setActiveImage] = useState(0);
  const [ampliada, setAmpliada] = useState(false);
  const mounted = useMounted();
  const hydrated = useAppSelector((state) => state.auth.hydrated);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data, isLoading, isError, error } = useCatalogProduct(productId);

  /* Quien mas vende este mismo medicamento. Solo con sesion: el endpoint la
     exige, y sin precios la comparacion no diria nada de todas formas. */
  const { data: offersData } = useGetMedicineOffersQuery(productId, {
    skip: !isAuthenticated,
  });
  /* Las ofertas del mismo medicamento se comparan por precio o por precio por
     unidad: una caja x 100 sale mas cara que una x 30, pero mas barata por
     tableta. */
  const [ordenOfertas, setOrdenOfertas] = useState<'precio' | 'unidad'>('unidad');
  const offers = [...(offersData?.data ?? [])].sort((a, b) =>
    ordenOfertas === 'unidad'
      ? (a.fromUnitPrice ?? Infinity) - (b.fromUnitPrice ?? Infinity)
      : (a.fromPrice ?? Infinity) - (b.fromPrice ?? Infinity),
  );

  if (isLoading) {
    return (
      <section className='section-b-space'>
        <div className='container-fluid-lg'>
          <div className='product-detail-skeleton' aria-hidden='true'>
            <div className='product-detail-skeleton-media' />
            <div className='product-detail-skeleton-lines'>
              <span />
              <span />
              <span />
            </div>
          </div>
          <span className='visually-hidden'>Cargando el producto</span>
        </div>
      </section>
    );
  }

  if (isError || !data) {
    return (
      <section className='section-b-space'>
        <div className='container-fluid-lg'>
          <div className='alert alert-danger'>
            {extractErrorMessage(error, 'Este producto no está disponible.')}
          </div>
          <Link href='/catalog' className='btn btn-primary'>
            Ver productos
          </Link>
        </div>
      </section>
    );
  }

  const product = data.data;
  const attributes = toDisplayPairs(product.attributes);
  const invima = product.catalogMedicine;
  const images = [...product.images].sort((a, b) => a.position - b.position);
  const cover = images[activeImage] ?? images[0] ?? null;
  const presentations = product.presentations;
  const conCum = presentations.some((p) => p.cum);

  /* El encabezado enseña desde cuanto sale, no el precio de un formato
     concreto: son varios y con reglas distintas, y elegir uno por el comprador
     seria decidir por el. El detalle lo da la caja de compra, que es donde se
     elige de verdad. */
  const precios = presentations
    .map((p) => p.price)
    .filter((price): price is number => price !== null);
  const desde = precios.length > 0 ? Math.min(...precios) : null;
  const variosPrecios = new Set(precios).size > 1;
  const moneda = presentations[0]?.currency ?? 'COP';
  /* En B2B se compara y se negocia sin IVA: esa cifra manda, y justo debajo
     va lo que de verdad se paga con el impuesto. Con un solo precio la
     etiqueta dice a que presentacion corresponde. */
  const gravado = taxRate(product.taxCategory) > 0;
  const presentacionDesde = presentations.find((p) => p.price === desde);
  const etiquetaPrecio =
    variosPrecios || !presentacionDesde
      ? 'Precio desde'
      : `Precio por ${presentacionDesde.name.toLocaleLowerCase('es-CO')}`;

  const enStock = presentations.some((p) => p.stock > 0);
  /* El registro del producto, o el del medicamento en el maestro del INVIMA
     cuando es un medicamento: alli lo pone el INVIMA y no el proveedor. */
  const registro = product.sanitaryRegistration ?? invima?.registroSanitario ?? null;
  const politica = product.supplierPolicy ?? {
    minOrderValue: null,
    deliveryDaysMin: null,
    deliveryDaysMax: null,
  };
  const plazo = plazoDeEntrega(politica.deliveryDaysMin, politica.deliveryDaysMax);
  const zonas = politica.zones ?? [];
  const zonaPais = zonas.find((zone) => zone.department === null);
  const otrasZonas = zonas.filter((zone) => zone.department !== null);

  return (
    <section className='section-b-space'>
      <div className='container-fluid-lg'>
        {/* Las migas en vez del "Volver al catalogo" que habia: dicen de donde
            se sale y tambien donde se esta, que es lo que le faltaba a quien
            llega aqui desde un buscador y no desde el catalogo. */}
        <Breadcrumbs
          steps={[
            { label: 'Inicio', href: '/' },
            { label: 'Catálogo de productos', href: '/catalog' },
            ...(product.categoryName
              ? [
                  {
                    label: product.categoryName,
                    href: `/catalog?categoryId=${product.categoryId}`,
                  },
                ]
              : []),
            { label: product.name },
          ]}
        />

        <Row className='g-4 g-lg-5'>
          <Col lg='6'>
            <div className='product-gallery'>
              <div className='product-gallery-main'>
                {cover ? (
                  /* La foto se amplia al hacer clic: una etiqueta o un registro
                     impreso en la caja no se lee al tamaño de la columna. */
                  <button
                    type='button'
                    className='product-gallery-zoom'
                    aria-label='Ampliar la imagen'
                    onClick={() => setAmpliada(true)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- las
                        imagenes viven en S3 y next/image exigiria declarar el
                        dominio del bucket en la configuracion. */}
                    <img src={cover.url} alt={cover.alt ?? product.name} />
                    <span className='product-gallery-zoom-hint'>
                      <Maximize2 size={14} /> Ampliar
                    </span>
                  </button>
                ) : (
                  <ImageIcon size={32} />
                )}
              </div>
              {ampliada && images.length > 0 && (
                <ImageLightbox
                  images={images}
                  index={Math.min(activeImage, images.length - 1)}
                  name={product.name}
                  onIndexChange={setActiveImage}
                  onClose={() => setAmpliada(false)}
                />
              )}

              {images.length > 1 && (
                <div className='product-gallery-thumbs'>
                  {images.map((image, index) => (
                    <button
                      type='button'
                      key={image.id}
                      aria-label={`Ver la imagen ${index + 1} de ${images.length}`}
                      aria-pressed={index === activeImage}
                      className={index === activeImage ? 'active' : undefined}
                      onClick={() => setActiveImage(index)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.url} alt={image.alt ?? product.name} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Col>

          <Col lg='6'>
            <div className='product-detail'>
              <div className='product-detail-tags'>
                {product.categoryName && (
                  <Link
                    href={`/catalog?categoryId=${product.categoryId}`}
                    className='product-detail-category'
                  >
                    {product.categoryName}
                  </Link>
                )}
                <span
                  className={`product-detail-stock${enStock ? '' : ' is-out'}`}
                >
                  {enStock ? 'Disponible' : 'Sin existencias'}
                </span>
              </div>

              <h1 className='product-detail-title'>{product.name}</h1>

              <p className='product-detail-supplier'>
                {/* Lo vende Suminia: el comprador nunca sabe quien es el
                    proveedor, y el producto se reconoce por su codigo. */}
                <strong>{product.referenceCode}</strong>
                {product.brand && (
                  <>
                    {' · '}
                    <span className='font-light'>Marca {product.brand}</span>
                  </>
                )}
              </p>

              {/* El registro sanitario a la vista y no solo en la tabla de
                  abajo: en el sector es lo primero que se busca para saber si
                  un producto se puede vender en Colombia. */}
              {/* Tambien cuando falta: que no este informado es un dato para
                  quien compra, y esconder la linea lo callaba. */}
              <p className='product-detail-registry'>
                Registro sanitario INVIMA{' '}
                {registro ? (
                  <strong>{registro}</strong>
                ) : (
                  <span className='font-light'>· no informado</span>
                )}
              </p>

              <ProductActions productId={product.id} productName={product.name} />

              {/* El precio arriba, pegado al titulo, como en cualquier ficha de
                  producto. Quien no puede verlo encuentra en su lugar la cifra
                  difuminada de `Price`, que dice que existe sin decir cual. */}
              <div className='product-detail-price'>
                {desde !== null ? (
                  <>
                    <span className='product-detail-price-label'>{etiquetaPrecio}</span>
                    <div className='product-detail-price-main'>
                      <strong>{formatPrice(desde, moneda)}</strong>
                      <span>{gravado ? 'Antes de IVA' : taxLabel(product.taxCategory)}</span>
                    </div>
                    {gravado && (
                      <span className='product-detail-price-tax'>
                        {formatPrice(priceWithTax(desde, product.taxCategory), moneda)} IVA
                        incluido ({Math.round(taxRate(product.taxCategory) * 100)}%)
                      </span>
                    )}
                    <small className='font-light'>
                      {moneda === 'COP'
                        ? 'Precios en pesos colombianos (COP)'
                        : `Precios en ${moneda}`}
                    </small>
                  </>
                ) : (
                  <Price value={null} currency={moneda} />
                )}
              </div>

              {product.description && (
                <p className='product-detail-description font-light'>
                  {product.description}
                </p>
              )}

              {/* La llamada va aqui, junto a lo que falta, y no al final de la
                  pagina: es donde el visitante se topa con que no ve el precio.

                  Solo para quien no ha entrado. A quien ya tiene sesion y espera
                  aprobacion se lo cuenta la franja de arriba, y pedirle que
                  registre la empresa que acaba de registrar no tiene sentido.
                  Espera a `mounted` y a `hydrated`, no solo al segundo: la
                  sesion se lee de localStorage, que el servidor no ve, y
                  `hydrated` puede llegar encendido al primer render si por
                  encima hay una frontera de Suspense. Es lo que le pasaba al
                  catalogo. */}
              {BuyBox && (
                <BuyBox
                  productName={product.name}
                  formats={presentations.map((presentation) => ({
                    presentationId: presentation.id,
                    name: presentation.name,
                    packaging: presentation.packaging,
                    price: presentation.price,
                    currency: presentation.currency,
                    minOrderQuantity: presentation.minOrderQuantity,
                    orderMultiple: presentation.orderMultiple,
                    stock: presentation.stock,
                    priceTiers: presentation.priceTiers ?? [],
                  }))}
                />
              )}

              {mounted && hydrated && !isAuthenticated && (
                <div className='public-price-cta'>
                  <Lock size={17} />
                  <div>
                    <strong>¿Necesitas el precio?</strong>
                    <p className='font-light'>
                      Registra tu empresa y, en cuanto quede aprobada, verás los
                      precios y podrás pedir.
                    </p>
                    <Link
                      href='/register'
                      className='btn btn-primary btn-sm'
                    >
                      Registrar mi empresa
                    </Link>
                  </div>
                </div>
              )}

              {/* Lo que en B2B se pregunta siempre antes de pedir. El minimo es
                  el del proveedor, sumado el pedido: el de cada presentacion
                  no se dice aqui sino en la caja de compra, donde rige. */}
              <ul className='product-detail-perks'>
                <li>
                  <Percent size={16} />
                  <span>{taxConditionLabel(product.taxCategory)}</span>
                </li>
                <li>
                  <Package size={16} />
                  <span>
                    {presentations.length}{' '}
                    {presentations.length === 1 ? 'presentación' : 'presentaciones'}
                  </span>
                </li>
                {/* Con zonas, el tiempo y el envio van juntos por destino: la
                    zona del pais como condicion general y, debajo, donde
                    cambian. Sin zonas, como se configuraban antes. */}
                {zonas.length > 0 ? (
                  <li>
                    <Truck size={16} />
                    <span>
                      {zonaPais
                        ? `${describeDeliveryDays(zonaPais.daysMin, zonaPais.daysMax)}, ${describeZoneShipping(zonaPais, moneda)}.`
                        : 'Entrega solo en zonas específicas.'}
                      {otrasZonas.map((zone) => (
                        <small
                          key={`${zone.department}|${zone.city ?? ''}`}
                          className='product-delivery-cities font-light'
                        >
                          {describeZone(zone, moneda)}
                        </small>
                      ))}
                      {describeExclusions(politica.coverageExclusions ?? []) && (
                        <small className='product-delivery-cities font-light'>
                          {describeExclusions(politica.coverageExclusions ?? [])}
                        </small>
                      )}
                      {!zonaPais && (
                        <small className='product-delivery-cities font-light'>
                          Sin entrega en los demás destinos.
                        </small>
                      )}
                    </span>
                  </li>
                ) : (
                  <>
                <li>
                  <Truck size={16} />
                  <span>
                    {plazo ?? 'Plazo de entrega por confirmar'}
                    {/* Las ciudades donde el proveedor entrega distinto: el
                        general vale para las demas. */}
                    {politica.deliveryTimes?.length ? (
                      <small className='product-delivery-cities font-light'>
                        {politica.deliveryTimes
                          .map((time) => `${time.city}: ${tiempo(time.daysMin, time.daysMax)}`)
                          .join(' · ')}
                        {plazo ? '. En las demás ciudades, el tiempo general.' : '.'}
                      </small>
                    ) : null}
                  </span>
                </li>
                <li>
                  <Send size={16} />
                  <span>
                    {describeLegacyShipping(politica, moneda)}
                    {politica.shippingCosts?.length ? (
                      <small className='product-delivery-cities font-light'>
                        {politica.shippingCosts
                          .map((row) => `${row.city}: ${formatPesos(row.cost, moneda)}`)
                          .join(' · ')}
                        . En las demás ciudades, el envío general.
                      </small>
                    ) : null}
                    {/* A donde despacha, si no es todo el pais: el comprador
                        tiene que saberlo antes de armar el pedido. */}
                  </span>
                </li>
                  </>
                )}
                <li>
                  <ShoppingBag size={16} />
                  <span>
                    {politica.minOrderValue !== null && politica.minOrderValue > 0
                      ? `Monto mínimo ${formatPesos(politica.minOrderValue, moneda)} + IVA`
                      : 'Sin monto mínimo'}
                  </span>
                </li>
              </ul>
            </div>
          </Col>
        </Row>

        {/* Todo lo que describe al producto, debajo y a lo ancho. Arriba va lo
            que hace falta para decidir la compra; aqui, lo que hace falta para
            comprobar que es el producto correcto. */}
        <div className='product-detail-sheet'>
          {(attributes.length > 0 || product.brand) && (
            <section className='product-detail-block'>
              <div className='box-head'>
                <h3>Especificaciones</h3>
              </div>
              <ul className='data-list'>
                {product.brand && (
                  <li>
                    <span className='font-light'>Marca</span>
                    <span>{product.brand}</span>
                  </li>
                )}
                {product.manufacturer && (
                  <li>
                    <span className='font-light'>Fabricante</span>
                    <span>{product.manufacturer}</span>
                  </li>
                )}
                {attributes.map((pair) => (
                  <li key={pair.key}>
                    <span className='font-light'>
                      {humanizeAttributeKey(pair.key)}
                    </span>
                    <span>{pair.value}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {invima && (
            <section className='product-detail-block'>
              <div className='box-head'>
                <h3>
                  <FileText size={18} className='me-2' />
                  Información del INVIMA
                </h3>
              </div>
              <ul className='data-list'>
                <li>
                  <span className='font-light'>Composición</span>
                  <span>
                    {invima.principiosActivos
                      .map((principio) =>
                        [principio.nombre, principio.cantidad, principio.unidad]
                          .filter(Boolean)
                          .join(' '),
                      )
                      .join(' + ')}
                  </span>
                </li>
                <li>
                  <span className='font-light'>Registro sanitario</span>
                  <span>{invima.registroSanitario}</span>
                </li>
                {invima.formaFarmaceutica && (
                  <li>
                    <span className='font-light'>Forma farmacéutica</span>
                    <span>{invima.formaFarmaceutica}</span>
                  </li>
                )}
                {invima.viasAdministracion.length > 0 && (
                  <li>
                    <span className='font-light'>Vía de administración</span>
                    <span>{invima.viasAdministracion.join(', ')}</span>
                  </li>
                )}
                {invima.titular && (
                  <li>
                    <span className='font-light'>Titular del registro</span>
                    <span>{invima.titular}</span>
                  </li>
                )}
              </ul>
            </section>
          )}

          <section className='product-detail-block'>
            <div className='box-head'>
              <h3>Presentaciones</h3>
            </div>

            <Table responsive className='align-middle format-table'>
              <thead>
                <tr>
                  <th>Presentación</th>
                  {conCum && <th>CUM</th>}
                  <th>Empaque</th>
                  <th>Contenido</th>
                  <th>Existencias</th>
                  <th className='text-end'>Precio</th>
                  <th className='text-end'>Precio por unidad</th>
                </tr>
              </thead>
              <tbody>
                {presentations.map((presentation) => (
                  <tr key={presentation.id}>
                    <td>
                      <strong>{presentation.name}</strong>
                    </td>
                    {conCum && (
                      <td className='font-light'>{presentation.cum ?? '—'}</td>
                    )}
                    <td className='font-light'>{presentation.packaging}</td>
                    <td className='font-light'>
                      {presentation.contentQuantity
                        ? cantidadConUnidad(
                            String(presentation.contentQuantity),
                            presentation.contentUnit ?? '',
                          )
                        : '—'}
                    </td>
                    <td className='font-light'>
                      {presentation.stock > 0 ? (
                        presentation.stock
                      ) : (
                        <span className='format-table-out'>
                          <ShieldOff size={13} /> agotado
                        </span>
                      )}
                    </td>
                    <td className='text-end'>
                      <Price
                        value={presentation.price}
                        currency={presentation.currency}
                      />
                    </td>
                    {/* Lo que compara de verdad una caja x 30 con una x 100. */}
                    <td className='text-end font-light'>
                      {unitPriceText(
                        presentation.price,
                        presentation.contentQuantity,
                        presentation.contentUnit,
                        presentation.currency,
                      ) ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </section>

          <ProductDocumentsSection
            productId={product.id}
            documents={product.publicDocuments ?? []}
          />

          {/* La razon de ser del maestro: el mismo medicamento, varios
              proveedores, un solo sitio para compararlos. */}
          {offers.length > 0 && (
            <section className='product-detail-block'>
              <div className='box-head offers-head'>
                <h3>
                  Otras ofertas de este medicamento
                  <span className='font-light'> · {offers.length}</span>
                </h3>
                <label className='offers-sort'>
                  <span className='font-light'>Ordenar por</span>
                  <select
                    className='form-control'
                    value={ordenOfertas}
                    onChange={(event) =>
                      setOrdenOfertas(event.target.value as 'precio' | 'unidad')
                    }
                  >
                    <option value='unidad'>Precio por unidad</option>
                    <option value='precio'>Precio</option>
                  </select>
                </label>
              </div>
              <ul className='medicine-offers'>
                {offers.map((offer) => (
                  <li key={offer.productId}>
                    <Link href={`/catalog/${offer.productId}`}>
                      <span className='offer-supplier'>
                        <strong>{offer.referenceCode}</strong>
                        <small className='font-light'>
                          {offer.presentationCount}{' '}
                          {offer.presentationCount === 1
                            ? 'presentación'
                            : 'presentaciones'}
                          {offer.inStock ? '' : ' · sin existencias'}
                        </small>
                      </span>
                      <span className='offer-price'>
                        <small className='font-light'>desde</small>
                        <strong>
                          <Price
                            value={offer.fromPrice}
                            currency={offer.currency}
                          />
                        </strong>
                        {offer.fromUnitPrice !== null && offer.unit && (
                          <small className='font-light d-block'>
                            {formatPrice(offer.fromUnitPrice, offer.currency)} por{' '}
                            {normalizeUnit(offer.unit)}
                          </small>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <RelatedProducts productId={product.id} categoryId={product.categoryId} />
        </div>
      </div>
    </section>
  );
};

export default PublicProductScreen;
