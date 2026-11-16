import { getServerI18n } from '@core/i18n/serverI18n';
import { WarehouseTransferPage } from '@features/inventory/warehouse/transfers/components/WarehouseTransferPage';
import { WarehouseProvider } from '@features/inventory/warehouse/transfers/providers/WarehouseProvider';
import { getWarehouseData } from '@services/api/warehouse/warehouseApi';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('warehouse.transfer.title') }) };
}

export default async function WarehouseTransfersPage() {
  const data = await getWarehouseData();
  return (
    <WarehouseProvider data={data}>
      <WarehouseTransferPage />
    </WarehouseProvider>
  );
}
