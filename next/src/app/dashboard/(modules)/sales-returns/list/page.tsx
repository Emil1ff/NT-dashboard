import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/sales-returns/list';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SalesReturnsListPage() {
  return <BusinessModuleRoute route={route} />;
}
