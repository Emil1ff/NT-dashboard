import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/pos-production';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsPosProductionPage() {
  return <BusinessModuleRoute route={route} />;
}
