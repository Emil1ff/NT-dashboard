import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/sales';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsSalesPage() {
  return <BusinessModuleRoute route={route} />;
}
