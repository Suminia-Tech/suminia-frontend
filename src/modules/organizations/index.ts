/* API publica del modulo. Nada fuera de modules/organizations debe importar
   rutas internas (../model, ../api, ../ui): solo lo que se exporta aqui. */

export { SuppliersScreen } from './ui/supplier/SuppliersScreen';
export { SupplierCompanyScreen } from './ui/supplier/MyCompanyScreen';
export { SupplierSummaryScreen } from './ui/supplier/SupplierSummaryScreen';
export { SupplierDetailScreen } from './ui/supplier/SupplierDetailScreen';
export { LogisticsDraftsProvider } from './ui/supplier/logistics/LogisticsDraftsProvider';
export { LogisticsHomeScreen } from './ui/supplier/logistics/LogisticsHomeScreen';
export { CoverageScreen } from './ui/supplier/logistics/CoverageScreen';
export { ShippingRatesScreen } from './ui/supplier/logistics/ShippingRatesScreen';
export { DeliveryTimesScreen } from './ui/supplier/logistics/DeliveryTimesScreen';
export { ScheduleScreen } from './ui/supplier/logistics/ScheduleScreen';
export {
  BuyerDeclarationScreen,
  SupplierDeclarationScreen,
} from './ui/common/DeclarationScreen';

export { BuyersScreen } from './ui/buyer/BuyersScreen';
export { BuyerDetailScreen } from './ui/buyer/BuyerDetailScreen';
export { BuyerCompanyScreen } from './ui/buyer/MyCompanyScreen';
export type { CompanySection } from './lib/companySections';
export { DeliveryLocationsScreen } from './ui/common/DeliveryLocationsScreen';
export { DeliveryLocationPicker } from './ui/common/DeliveryLocationPicker';
/* La sede a la que se entregaria, para el catalogo. */
export { DeliveryCityPicker } from './ui/buyer/DeliveryCityPicker';
export { DeliveryLocationFilter } from './ui/buyer/DeliveryLocationFilter';

export { default as organizationsReducer } from './model/organizationsSlice';

export { useGetBuyersQuery } from './api/buyersApi';

export {
  useGetSuppliersQuery,
  useGetSupplierQuery,
  useUpdateSupplierMutation,
  useApproveSupplierMutation,
  useDeleteSupplierMutation,
} from './api/suppliersApi';

export type {
  Organization,
  OrganizationStatus,
  OrganizationType,
} from './model/organization.types';
export type { Supplier, UpdateSupplierRequest } from './model/supplier.types';
export type { Buyer, UpdateBuyerRequest } from './model/buyer.types';
export type { DeliveryLocation } from './model/deliveryLocation.types';
export { useGetDeliveryLocationsQuery } from './api/deliveryLocationsApi';
