import { getServerI18n } from '@core/i18n/serverI18n';
import { WarehousePage } from '@features/inventory/warehouse/warehouses/components/WarehousePage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('warehouse.listTitle') }) };
}

export default async function WarehouseWarehousesPage() {
  return <WarehousePage />;
}
