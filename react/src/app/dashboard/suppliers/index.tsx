import { getServerI18n } from '@core/i18n/serverI18n';
import { SupplierPage } from '@features/commerce/supplier/components/SupplierPage';
import { SupplierProvider } from '@features/commerce/supplier/providers/SupplierProvider';
import { getSuppliers } from '@services/api/supplier/supplierApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('supplier.listTitle') }) };
}

export default async function SuppliersPage() {
  const data = await getSuppliers();

  return (
    <SupplierProvider data={data}>
      <SupplierPage />
    </SupplierProvider>
  );
}
