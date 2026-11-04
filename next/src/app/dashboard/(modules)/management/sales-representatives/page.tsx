import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/management/sales-representatives';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ManagementSalesRepresentativesPage() {
  return <BusinessModuleRoute route={route} />;
}
