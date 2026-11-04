import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/purchases';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsPurchasesPage() {
  return <BusinessModuleRoute route={route} />;
}
