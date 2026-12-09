import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import {
  number,
  record,
  relationName,
  requiredId,
  rows,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';
import { posRequest } from '@services/api/pos/posClient';
import {
  warehouseTransferStatuses,
  warehouseTransferKinds,
  type TransferReceiptInput,
  type TransferStock,
  type TransferWarehouse,
  type WarehouseTransfer,
  type WarehouseTransferAction,
  type WarehouseTransferDetail,
  type WarehouseTransferInput,
  type WarehouseTransferKind
} from './warehouseTransferTypes';

const path = 'api/v100/admin/warehouse-transfers';

function transferStatus(value: unknown) {
  return warehouseTransferStatuses.find((status) => status === value);
}

function transferSummary(item: PosRecord): WarehouseTransfer {
  return {
    id: requiredId(item.id, 'Warehouse transfer'),
    date: text(item.date),
    type: warehouseTransferKinds.find((kind) => kind === item.transfer_type),
    sourceWarehouse: relationName(item.from_warehouse),
    destinationWarehouse: relationName(item.to_warehouse),
    status: transferStatus(item.status),
    createdBy: relationName(item.creator),
    canView: record(item.abilities).view === true
  };
}

export async function getWarehouseTransfers(options: PosPageOptions = {}) {
  const page = await posPage(path, { ...options, query: { ...options.query, summary: true } });
  return { items: page.items.map(transferSummary), total: page.total };
}

export async function getWarehouseTransfer(
  id: number,
  signal?: AbortSignal
): Promise<WarehouseTransferDetail> {
  const value = await posRequest<PosRecord>(path + '/' + id, { signal });
  const available = record(value.abilities);
  const abilities: WarehouseTransferDetail['abilities'] = {};
  for (const action of ['send', 'receive', 'confirm', 'cancel'] as const) {
    if (available[action] === true) abilities[action] = true;
  }
  return {
    ...transferSummary(value),
    notes: text(value.notes),
    linkedInvoiceId: value.linked_invoice_id == null ? undefined : requiredId(value.linked_invoice_id, 'Invoice'),
    abilities,
    supportsPartialReceipt: value.supports_partial_receipt === true,
    items: rows(value.items).map((item) => ({
      id: requiredId(item.id, 'Warehouse transfer item'),
      productId: requiredId(item.product_id, 'Product'),
      productName: text(item.product_name),
      stockLabel: text(item.stock_label),
      quantity: number(item.quantity),
      received: number(item.received_quantity),
      returned: number(item.returned_quantity)
    })),
    history: rows(value.history).map((event) => ({
      id: requiredId(event.id, 'Warehouse transfer history'),
      status: transferStatus(event.status),
      at: text(event.at),
      by: text(event.by),
      note: text(event.note)
    })),
    milestones: (['sent', 'received', 'confirmed'] as const).flatMap((action) => {
      const at = text(value[action + '_at']);
      const by = text(value[action + '_by']);
      return at || by ? [{ action, by, at }] : [];
    })
  };
}

export async function getTransferWarehouses(signal?: AbortSignal): Promise<TransferWarehouse[]> {
  const warehouses = await posRequest<PosRecord[]>(path + '/warehouses', { signal });
  return warehouses.map((warehouse) => ({
    id: requiredId(warehouse.id, 'Transfer warehouse'),
    name: text(warehouse.name),
    directSource: warehouse.direct_source === true,
    directDestination: warehouse.direct_destination === true
  }));
}

export async function getTransferStocks(
  type: WarehouseTransferKind,
  warehouseId: string,
  search: string,
  page: number,
  signal?: AbortSignal
) {
  const result = await posPage(path + '/stocks', {
    page,
    perPage: 30,
    signal,
    query: { type, warehouse_id: warehouseId, q: search || undefined }
  });
  return {
    lastPage: result.lastPage,
    items: result.items.map((item): TransferStock => ({
      id: requiredId(item.id, 'Transfer stock'),
      productId: requiredId(item.product_id, 'Product'),
      productName: text(item.product_name),
      label: text(item.label),
      availableQuantity: number(item.available_quantity)
    }))
  };
}

export async function createWarehouseTransfer(input: WarehouseTransferInput, requestKey: string) {
  const payload = await posRequest<PosRecord>(path, {
    method: 'POST',
    body: JSON.stringify({
      request_key: requestKey,
      date: input.date,
      notes: input.notes || null,
      transfer_type: input.type,
      items: input.items.map(({ stock, quantity }) => ({
        product_id: stock.productId,
        product_stock_id: stock.id,
        from_warehouse_id: input.sourceId,
        to_warehouse_id: input.destinationId,
        quantity
      }))
    })
  });
  return transferSummary(payload);
}

export async function runWarehouseTransferAction(
  id: number,
  action: Exclude<WarehouseTransferAction, 'receive'>
): Promise<void> {
  await posRequest(path + '/' + id + '/' + action, { method: 'POST' });
}

export async function receiveWarehouseTransfer(
  id: number,
  input: TransferReceiptInput
): Promise<void> {
  await posRequest(path + '/' + id + '/receive', {
    method: 'POST',
    body: JSON.stringify({ operation_key: input.operationKey, quantities: input.quantities })
  });
}
