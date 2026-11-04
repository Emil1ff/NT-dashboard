import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/expenses';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsExpensesPage() {
  return <BusinessModuleRoute route={route} />;
}
