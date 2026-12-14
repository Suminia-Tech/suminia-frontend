import type { Metadata } from 'next';

import { AddToCartButton, CartScreen } from '@/modules/cart';
import {
  CreateQuoteButton,
  EligibleProductsProvider,
  OrderSummary,
  ShipmentFreeShipping,
  ShipmentTotals,
} from '@/modules/orders';
import { EligibleProductsList, FavoriteToggle } from '@/modules/products';
import { Breadcrumbs } from '@/shared/ui';

export const metadata: Metadata = {
  title: 'Mi carrito',
  description: 'Lo que vas a pedir, agrupado por proveedor.',
};

export default function CarritoPage() {
  return (
    <section className='section-b-space'>
      <div className='container-fluid-lg'>
        <Breadcrumbs
          steps={[
            { label: 'Inicio', href: '/' },
            { label: 'Catálogo de productos', href: '/catalog' },
            { label: 'Mi carrito' },
          ]}
        />

        <div className='box-head'>
          <h3>Mi carrito</h3>
        </div>
        {/* La cotizacion es de orders: el carrito solo le da el sitio. */}
        {/* "Ver productos elegibles" abre un panel con la lista de products y
            el boton de agregar de cart: orders los recibe de aqui. */}
        <EligibleProductsProvider List={EligibleProductsList} Action={AddToCartButton}>
          <CartScreen
            extra={<CreateQuoteButton />}
            Summary={OrderSummary}
            GroupShipping={ShipmentFreeShipping}
            GroupTotals={ShipmentTotals}
            Favorite={FavoriteToggle}
          />
        </EligibleProductsProvider>
      </div>
    </section>
  );
}
