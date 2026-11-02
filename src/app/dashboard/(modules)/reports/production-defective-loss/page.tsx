import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/production-defective-loss';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsProductionDefectiveLossPage() {
  return <BusinessModuleRoute route={route} />;
}
