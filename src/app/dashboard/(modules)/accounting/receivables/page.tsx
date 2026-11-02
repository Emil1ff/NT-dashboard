import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/receivables';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingReceivablesPage() {
  return <BusinessModuleRoute route={route} />;
}
