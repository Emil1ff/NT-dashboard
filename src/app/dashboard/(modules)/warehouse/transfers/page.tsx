import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/warehouse/transfers';

export const metadata = getBusinessModuleMetadata(route);

export default function WarehouseTransfersPage() {
  return <BusinessModuleRoute route={route} />;
}
