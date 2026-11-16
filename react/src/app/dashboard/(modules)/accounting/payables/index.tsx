import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/payables';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingPayablesPage() {
  return <BusinessModuleRoute route={route} />;
}
