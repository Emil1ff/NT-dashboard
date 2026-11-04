import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/profit-loss';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsProfitLossPage() {
  return <BusinessModuleRoute route={route} />;
}
