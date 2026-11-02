import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/sales';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
