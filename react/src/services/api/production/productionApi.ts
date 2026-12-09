import type { LookupPageLoader } from '@shared/lib/lookupPage';
import { posRequest } from '@services/api/pos/posClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { number, text, type PosRecord } from '@services/api/pos/posPayload';
import type {
  ProductionBatch,
  ProductionBatchDetail,
  ProductionDevice,
  ProductionDeviceDetail,
  ProductionHistory,
  ProductionFields,
  ProductionOrder,
  ProductionOrderInput,
  ProductionAction,
  ProductionPackage,
  ProductionPackageDetail,
  ProductionTraceDetail,
  ProductionResponse,
  ProductionStockReceipt
} from './productionTypes';

async function productionList<T>(
  kind: string,
  options: PosPageOptions,
  map: (item: PosRecord) => T
): Promise<ProductionResponse<T>> {
  const page = await posPage(`api/v100/admin/production-dashboard/${kind}`, options);
  return { success: true, items: page.items.map(map), total: page.total };
}

export function productionOrderOptions(
  kind: 'warehouses' | 'responsibles' | 'integrations'
): LookupPageLoader {
  return async ({ search, page, signal }) => {
    const result = await posPage(`api/v100/admin/production-dashboard/order-options/${kind}`, {
      page,
      perPage: 25,
      signal,
      query: { q: search || undefined }
    });
    return {
      options: result.items.map((item) => ({ value: text(item.id), label: text(item.name) })),
      lastPage: result.lastPage
    };
  };
}

export async function updateProductionOrder(id: number, values: Partial<ProductionOrderInput>) {
  const result = await posRequest<{ sync_status: string }>(
    `api/v100/admin/production-dashboard/orders/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(values)
    }
  );
  return { syncStatus: result.sync_status };
}

export async function runProductionAction(
  kind: 'orders' | 'batches' | 'stock-receipts',
  id: number,
  action: ProductionAction
) {
  const result = await posRequest<{ sync_status: string }>(
    `api/v100/admin/production-dashboard/${kind}/${id}/${action}`,
    {
      method: 'POST'
    }
  );
  return { syncStatus: result.sync_status };
}

export async function getProductionOrders(
  options: PosPageOptions = {}
): Promise<ProductionResponse<ProductionOrder>> {
  return productionList('orders', options, (item) => ({
    id: number(item.id),
    code: text(item.code),
    productName: text(item.product_name),
    sku: text(item.product_sku),
    muk: text(item.product_muk),
    templateCode: text(item.template_code),
    warehouse: text(item.warehouse),
    warehouseId: text(item.warehouse_id),
    responsibleUserId: text(item.responsible_user_id),
    status: text(item.status),
    planQuantity: number(item.plan_quantity),
    completedQuantity: number(item.completed_quantity),
    remainingQuantity: number(item.remaining_quantity),
    priority: text(item.priority),
    responsible: text(item.responsible),
    remoteId: text(item.remote_id),
    templateRemoteId: text(item.template_remote_id),
    versionRemoteId: text(item.version_remote_id),
    versionCode: text(item.version_code),
    unit: text(item.unit),
    planStart: text(item.plan_start).replace(' ', 'T').slice(0, 16),
    planEnd: text(item.plan_end).replace(' ', 'T').slice(0, 16),
    notes: text(item.notes)
  }));
}

export async function createProductionOrder(
  values: Partial<ProductionOrderInput>
): Promise<{ syncStatus?: string }> {
  const created = await posRequest<{ sync_status?: string }>(
    'api/v100/admin/production-dashboard/orders',
    {
      method: 'POST',
      body: JSON.stringify(values)
    }
  );
  return { syncStatus: created.sync_status };
}

export async function getProductionBatches(
  options: PosPageOptions = {}
): Promise<ProductionResponse<ProductionBatch>> {
  return productionList('batches', options, (item) => ({
    id: number(item.id),
    code: text(item.code),
    productName: text(item.product_name),
    warehouse: text(item.warehouse),
    status: text(item.status),
    quantities: `${number(item.actual_quantity)} / ${number(item.plan_quantity)}`,
    operatorDevice: text(item.operator_device)
  }));
}

export async function getProductionStockReceipts(
  options: PosPageOptions = {}
): Promise<ProductionResponse<ProductionStockReceipt>> {
  return productionList('stock-receipts', options, (item) => ({
    id: number(item.id),
    externalReceipt: text(item.external_receipt_id),
    batchCode: text(item.external_batch_code),
    warehouse: text(item.warehouse_name),
    lines: number(item.items_count),
    usable: number(item.accepted_quantity_total),
    defective: number(item.defective_quantity_total),
    loss: number(item.loss_quantity_total),
    status: text(item.sync_status),
    syncedAt: text(item.last_synced_at)
  }));
}

export async function getProductionDevices(
  options: PosPageOptions = {}
): Promise<ProductionResponse<ProductionDevice>> {
  return productionList('devices', options, (item) => ({
    id: number(item.id),
    code: text(item.code),
    device: text(item.name),
    workshop: text(item.workshop),
    identity: text(item.identity),
    status: text(item.status),
    performance: text(item.total_produced)
  }));
}

export async function getProductionPackages(
  options: PosPageOptions = {}
): Promise<ProductionResponse<ProductionPackage>> {
  return productionList('packages', options, (item) => ({
    id: number(item.id),
    code: text(item.code),
    trace: text(item.trace),
    productName: text(item.product_name),
    batchOrder: text(item.batch_order),
    warehouse: text(item.warehouse),
    quantity: item.quantity == null ? undefined : number(item.quantity),
    status: text(item.status),
    label: text(item.label),
    date: text(item.date),
    type: text(item.type)
  }));
}

const productionPath = 'api/v100/admin/production-dashboard';

export function getProductionOrder(id: number, signal?: AbortSignal) {
  return posRequest<{ fields: ProductionFields }>(productionPath + '/orders/' + id, { signal });
}

export function getProductionBatch(id: number, signal?: AbortSignal) {
  return posRequest<ProductionBatchDetail>(productionPath + '/batches/' + id, { signal });
}

export function getProductionEvents(
  kind: 'orders' | 'batches',
  id: number,
  page: number,
  signal?: AbortSignal
) {
  return posRequest<ProductionHistory>(productionPath + '/' + kind + '/' + id + '/events', {
    signal,
    query: { page }
  });
}

export function getProductionBatchUsage(id: number, page: number, signal?: AbortSignal) {
  return posRequest<ProductionHistory>(productionPath + '/batches/' + id + '/usage', {
    signal,
    query: { page }
  });
}

export function getProductionDevice(id: number, signal?: AbortSignal) {
  return posRequest<ProductionDeviceDetail>(`${productionPath}/devices/${id}`, { signal });
}

export function getProductionPackage(id: number, signal?: AbortSignal) {
  return posRequest<ProductionPackageDetail>(`${productionPath}/packages/${id}`, { signal });
}

export function getProductionTrace(token: string, signal?: AbortSignal) {
  return posRequest<ProductionTraceDetail>(`${productionPath}/trace`, { signal, query: { token } });
}

export function getPackageMovements(id: number, page: number, signal?: AbortSignal) {
  return posRequest<ProductionHistory>(`${productionPath}/packages/${id}/movements`, {
    signal,
    query: { page }
  });
}

export function getDeviceMaintenance(id: number, page: number, signal?: AbortSignal) {
  return posRequest<ProductionHistory>(`${productionPath}/devices/${id}/maintenance`, {
    signal,
    query: { page }
  });
}

export function getProductionMaintenance(options: PosPageOptions = {}) {
  return posRequest<ProductionHistory>(`${productionPath}/maintenance`, {
    signal: options.signal,
    query: { ...options.query, page: options.page, per_page: options.perPage }
  });
}

export function updateProductionDeviceStatus(id: number, status: string) {
  return posRequest<{ sync_status: string }>(`${productionPath}/devices/${id}/status`, {
    method: 'POST',
    body: JSON.stringify({ status })
  });
}

export function confirmProductionMaintenance(id: number) {
  return posRequest<{ sync_status: string }>(`${productionPath}/maintenance/${id}/confirm`, {
    method: 'POST'
  });
}

export function requestProductionLabel(id: number) {
  return posRequest<{ sync_status: string }>(`${productionPath}/packages/${id}/print-label`, {
    method: 'POST'
  });
}

export function requestProductionRecreation(id: number) {
  return posRequest<{ sync_status: string }>(`${productionPath}/trace/${id}/recreate-order`, {
    method: 'POST'
  });
}

export function getProductionReceipt(id: number, signal?: AbortSignal) {
  return posRequest<{ fields: ProductionFields }>(`${productionPath}/stock-receipts/${id}`, {
    signal
  });
}

export function getProductionReceiptLines(id: number, page: number, signal?: AbortSignal) {
  return posRequest<ProductionHistory>(`${productionPath}/stock-receipts/${id}/lines`, {
    signal,
    query: { page }
  });
}
