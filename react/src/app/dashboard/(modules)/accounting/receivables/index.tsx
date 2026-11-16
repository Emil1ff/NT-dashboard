import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/receivables';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function AccountingReceivablesPage() {
  return <BusinessModuleRoute route={route} />;
}
