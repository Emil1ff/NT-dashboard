import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/accounting/payables';

export const metadata = getBusinessModuleMetadata(route);

export default function AccountingPayablesPage() {
  return <BusinessModuleRoute route={route} />;
}
