import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';
import { ProductionSnapshotReportPage } from '@features/reports/suite/components/ProductionSnapshotReportPage';
import { getProductionReport } from '@services/api/reports/reportSuiteApi';

const route = '/dashboard/reports/production-devices';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default async function ReportsProductionDevicesPage() {
  const data = await getProductionReport('productionDevices');
  return <ProductionSnapshotReportPage kind='productionDevices' data={data} />;
}
