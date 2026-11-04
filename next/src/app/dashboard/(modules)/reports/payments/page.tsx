import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/payments';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsPaymentsPage() {
  return <BusinessModuleRoute route={route} />;
}
