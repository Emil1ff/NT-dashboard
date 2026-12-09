import { getServerI18n } from '@core/i18n/serverI18n';
import { WarehouseTransferPage } from '@features/inventory/warehouse/transfers/components/WarehouseTransferPage';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('metadata.dashboardTitle', { title: t('warehouse.transfer.title') }) };
}

export default async function WarehouseTransfersPage() {
  return <WarehouseTransferPage />;
}
