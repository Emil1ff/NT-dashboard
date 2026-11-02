import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/profit-loss';

export const metadata = getBusinessModuleMetadata(route);

export default function ReportsProfitLossPage() {
  return <BusinessModuleRoute route={route} />;
}
