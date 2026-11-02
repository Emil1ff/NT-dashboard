import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/expenses';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsExpensesPage() {
  return <BusinessModuleRoute route={route} />;
}
