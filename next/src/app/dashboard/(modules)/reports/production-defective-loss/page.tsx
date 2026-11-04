import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-defective-loss';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsProductionDefectiveLossPage() {
  return <BusinessModuleRoute route={route} />;
}
