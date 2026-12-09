import { getServerI18n } from '@core/i18n/serverI18n';
import { ReportSuitePage } from '@features/analytics/reports/suite/components/ReportSuitePage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('product.health.defective.title') }) };
}

export default async function ProductDefectiveProductsPage() {
  return <ReportSuitePage kind='defectiveProducts' />;
}
