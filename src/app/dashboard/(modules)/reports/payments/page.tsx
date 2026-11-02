import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/payments';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsPaymentsPage() {
  return <BusinessModuleRoute route={route} />;
}
