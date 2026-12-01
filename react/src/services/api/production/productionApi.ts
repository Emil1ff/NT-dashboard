import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { number, text, type PosRecord } from '@services/api/pos/posPayload';
import type {
  ProductionBatch,
  ProductionDevice,
  ProductionOrder,
  ProductionOrderInput,
  ProductionPackage,
  ProductionResponse,
  ProductionStockReceipt
} from './productionTypes';

const orderStorageKey = 'nt-dashboard-production-orders';

function response<T>(items: T[]): ProductionResponse<T> {
  return { success: true, items: [...items], total: items.length };
}

function productionStatus(value: unknown): ProductionOrder['status'] {
  const status = text(value);
  return status === 'planned' || status === 'active' || status === 'completed' ? status : 'draft';
}

async function productionRows(kind: string): Promise<PosRecord[]> {
  return posCollection(`api/v100/admin/production-dashboard/${kind}`);
}

export async function getProductionOrders(): Promise<ProductionResponse<ProductionOrder>> {
  if (isPosConfigured()) return response((await productionRows('orders')).map((item) => ({
    id: number(item.id), code: text(item.code), productName: text(item.product_name),
    sku: text(item.product_sku), muk: text(item.product_muk), templateCode: text(item.template_code),
    warehouse: text(item.warehouse), status: productionStatus(item.status),
    planQuantity: number(item.plan_quantity), completedQuantity: number(item.completed_quantity),
    remainingQuantity: number(item.remaining_quantity), priority: text(item.priority),
    responsible: text(item.responsible), remoteId: text(item.remote_id),
    templateRemoteId: text(item.template_remote_id), versionRemoteId: text(item.version_remote_id),
    versionCode: text(item.version_code), unit: text(item.unit),
    planStart: text(item.plan_start), planEnd: text(item.plan_end), notes: text(item.notes)
  })));
  return response(readLocalRecords<ProductionOrder>(orderStorageKey, []));
}

export async function createProductionOrder(
  values: ProductionOrderInput
): Promise<ProductionResponse<ProductionOrder>> {
  if (isPosConfigured()) {
    const created = await posRequest<{ sync_status?: string }>('api/v100/admin/production-dashboard/orders', {
      method: 'POST', body: JSON.stringify(values)
    });
    return { ...await getProductionOrders(), syncStatus: created.sync_status };
  }
  const items = readLocalRecords<ProductionOrder>(orderStorageKey, []);
  const id = items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  const record: ProductionOrder = {
    ...values,
    id,
    code: values.code || `PRD-${String(id).padStart(5, '0')}`,
    remainingQuantity: Math.max(values.planQuantity - values.completedQuantity, 0)
  };
  const nextItems = [record, ...items];
  saveLocalRecords(orderStorageKey, nextItems);
  return response(nextItems);
}

export async function getProductionBatches(): Promise<ProductionResponse<ProductionBatch>> {
  if (isPosConfigured()) return response((await productionRows('batches')).map((item) => ({
    id: number(item.id), code: text(item.code), productName: text(item.product_name),
    warehouse: text(item.warehouse), status: productionStatus(item.status),
    quantities: `${number(item.actual_quantity)} / ${number(item.plan_quantity)}`,
    operatorDevice: text(item.operator_device)
  })));
  return response([]);
}

export async function getProductionStockReceipts(): Promise<
  ProductionResponse<ProductionStockReceipt>
> {
  if (isPosConfigured()) return response((await productionRows('stock-receipts')).map((item) => ({
    id: number(item.id), externalReceipt: text(item.external_receipt_id),
    batchCode: text(item.external_batch_code), warehouse: text(item.warehouse_name),
    lines: number(item.items_count), usable: number(item.accepted_quantity_total),
    defective: number(item.defective_quantity_total), loss: number(item.loss_quantity_total),
    status: productionStatus(item.sync_status), syncedAt: text(item.last_synced_at)
  })));
  return response([]);
}

export async function getProductionDevices(): Promise<ProductionResponse<ProductionDevice>> {
  if (isPosConfigured()) return response((await productionRows('devices')).map((item) => ({
    id: number(item.id), code: text(item.code), device: text(item.name),
    workshop: text(item.workshop), identity: text(item.identity),
    status: productionStatus(item.status), performance: String(number(item.total_produced))
  })));
  return response([]);
}

export async function getProductionPackages(): Promise<ProductionResponse<ProductionPackage>> {
  if (isPosConfigured()) return response((await productionRows('packages')).map((item) => ({
    id: number(item.id), code: text(item.code), trace: text(item.trace),
    productName: text(item.product_name), batchOrder: text(item.batch_order),
    warehouse: text(item.warehouse), quantity: number(item.quantity),
    status: productionStatus(item.status), label: text(item.label),
    date: text(item.date), type: text(item.type)
  })));
  return response([]);
}
