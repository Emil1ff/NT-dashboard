import { getServerI18n } from '@core/i18n/serverI18n';
import { WarehouseProvider } from '@features/warehouse/components/WarehouseProvider';
import { WarehouseTransferPage } from '@features/warehouse/components/WarehouseTransferPage';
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
