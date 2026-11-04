import {
  BusinessModuleRoute,
  getBusinessModuleMetadata
} from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/reports/defective-products';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function ReportsDefectiveProductsPage() {
  return <BusinessModuleRoute route={route} />;
}
