import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production/stock-receipts';

export const metadata = getBusinessModuleMetadata(route);

export default function ProductionStockReceiptsPage() {
  return <BusinessModuleRoute route={route} />;
}
