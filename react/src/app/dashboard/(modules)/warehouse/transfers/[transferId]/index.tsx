import { WarehouseTransferPage } from '@features/inventory/warehouse/transfers/components/WarehouseTransferPage';

export default async function WarehouseTransferDetailRoute({
  params
}: {
  params: Promise<{ transferId: string }>;
}) {
  const id = Number((await params).transferId);
  return (
    <WarehouseTransferPage
      initialTransferId={Number.isSafeInteger(id) && id > 0 ? id : undefined}
    />
  );
}
