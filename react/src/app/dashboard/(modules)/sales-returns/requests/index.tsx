import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/sales-returns/requests';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SalesReturnsRequestsPage() {
  return <BusinessModuleRoute route={route} />;
}
