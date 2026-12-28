/* API publica del modulo. Nada fuera de modules/products debe importar rutas
   internas (../model, ../api, ../ui): solo lo que se exporta aqui. */

/* Una pantalla por lado del marketplace. No comparten componente: el proveedor
   administra su catalogo y el comprador lo navega, que son dos trabajos
   distintos aunque lean el mismo endpoint. */
export { MyProductsScreen } from './ui/supplier/MyProductsScreen';
export { CategoriesScreen } from './ui/admin/CategoriesScreen';
export { ProductReviewQueueScreen } from './ui/admin/ProductReviewQueueScreen';
export { ProductReviewScreen } from './ui/admin/ProductReviewScreen';

/* Las publicas se sirven desde (suminia)/: mismo modulo, otra lectura. Lo que
   cambia no es la pantalla, es que la respuesta no trae precios. */
export { PublicCatalogScreen } from './ui/public/PublicCatalogScreen';
export { PublicProductScreen } from './ui/public/PublicProductScreen';
export { FavoritesScreen } from './ui/buyer/FavoritesScreen';
/* El corazon de las lineas del carrito: lo pone la pagina del carrito. */
export { FavoriteToggle } from './ui/buyer/FavoriteToggle';
/* Lo que suma al mismo envio que un producto del carrito. */
export { EligibleProductsList } from './ui/buyer/EligibleProductsList';
/* El buscador de la cabecera, con sugerencias. */
export { CatalogSearch } from './ui/public/CatalogSearch';
export { FeaturedProducts } from './ui/public/FeaturedProducts';
export { CategoryPanels } from './ui/public/CategoryPanels';

export {
  useGetPublicCategoriesQuery,
  useGetProductsQuery,
  useGetProductQuery,
  useGetCategoriesQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} from './api/productsApi';

export type {
  Product,
  ProductCategory,
  ProductImage,
  ProductPresentation,
  ProductStatus,
  ProductType,
} from './model/product.types';
