import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/sales';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
