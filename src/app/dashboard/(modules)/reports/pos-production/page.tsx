import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/pos-production';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsPosProductionPage() {
  return <BusinessModuleRoute route={route} />;
}
