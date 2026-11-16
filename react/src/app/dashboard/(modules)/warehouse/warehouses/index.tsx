import { getServerI18n } from '@core/i18n/serverI18n';
import { WarehousePage } from '@features/inventory/warehouse/warehouses/components/WarehousePage';
import { WarehouseProvider } from '@features/inventory/warehouse/warehouses/providers/WarehouseProvider';
import { getWarehouseData } from '@services/api/warehouse/warehouseApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('warehouse.listTitle') }) };
}

export default async function WarehouseWarehousesPage() {
  const data = await getWarehouseData();
  return (
    <WarehouseProvider data={data}>
      <WarehousePage />
    </WarehouseProvider>
  );
}
