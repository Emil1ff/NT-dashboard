import { getServerI18n } from '@core/i18n/serverI18n';
import { SupplierPage } from '@features/commerce/supplier/components/SupplierPage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('supplier.listTitle') }) };
}

export default async function SuppliersPage() {
  return <SupplierPage />;
}
