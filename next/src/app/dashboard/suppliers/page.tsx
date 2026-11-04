import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/suppliers';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function SuppliersPage() {
  return <BusinessModuleRoute route={route} />;
}
