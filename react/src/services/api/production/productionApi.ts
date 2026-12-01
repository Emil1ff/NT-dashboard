import { posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { number, text, type PosRecord } from '@services/api/pos/posPayload';
import type {
  ProductionBatch,
  ProductionDevice,
  ProductionOrder,
  ProductionOrderInput,
  ProductionOrderOptions,
  ProductionPackage,
  ProductionResponse,
  ProductionStockReceipt
} from './productionTypes';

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

export async function getProductionOrderOptions(): Promise<ProductionOrderOptions> {
  const [warehouses, users] = await Promise.all([
    posCollection('api/v100/admin/warehouses'),
    posCollection('api/v100/admin/users')
  ]);
  return {
    warehouses: warehouses.flatMap((item) => {
      const name = text(item.name).trim();
      return name ? [{ value: name, label: name }] : [];
    }),
    responsibles: users.flatMap((item) => {
      const name =
        text(item.name).trim() ||
        `${text(item.first_name)} ${text(item.last_name)}`.trim() ||
        text(item.email).trim();
      return name ? [{ value: name, label: name }] : [];
    })
  };
}

export async function getProductionOrders(): Promise<ProductionResponse<ProductionOrder>> {
  return response(
    (await productionRows('orders')).map((item) => ({
      id: number(item.id),
      code: text(item.code),
      productName: text(item.product_name),
      sku: text(item.product_sku),
      muk: text(item.product_muk),
      templateCode: text(item.template_code),
      warehouse: text(item.warehouse),
      status: productionStatus(item.status),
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
      planStart: text(item.plan_start),
      planEnd: text(item.plan_end),
      notes: text(item.notes)
    }))
  );
}

export async function createProductionOrder(
  values: ProductionOrderInput
): Promise<ProductionResponse<ProductionOrder>> {
  const created = await posRequest<{ sync_status?: string }>(
    'api/v100/admin/production-dashboard/orders',
    {
      method: 'POST',
      body: JSON.stringify(values)
    }
  );
  return { ...(await getProductionOrders()), syncStatus: created.sync_status };
}

export async function getProductionBatches(): Promise<ProductionResponse<ProductionBatch>> {
  return response(
    (await productionRows('batches')).map((item) => ({
      id: number(item.id),
      code: text(item.code),
      productName: text(item.product_name),
      warehouse: text(item.warehouse),
      status: productionStatus(item.status),
      quantities: `${number(item.actual_quantity)} / ${number(item.plan_quantity)}`,
      operatorDevice: text(item.operator_device)
    }))
  );
}

export async function getProductionStockReceipts(): Promise<
  ProductionResponse<ProductionStockReceipt>
> {
  return response(
    (await productionRows('stock-receipts')).map((item) => ({
      id: number(item.id),
      externalReceipt: text(item.external_receipt_id),
      batchCode: text(item.external_batch_code),
      warehouse: text(item.warehouse_name),
      lines: number(item.items_count),
      usable: number(item.accepted_quantity_total),
      defective: number(item.defective_quantity_total),
      loss: number(item.loss_quantity_total),
      status: productionStatus(item.sync_status),
      syncedAt: text(item.last_synced_at)
    }))
  );
}

export async function getProductionDevices(): Promise<ProductionResponse<ProductionDevice>> {
  return response(
    (await productionRows('devices')).map((item) => ({
      id: number(item.id),
      code: text(item.code),
      device: text(item.name),
      workshop: text(item.workshop),
      identity: text(item.identity),
      status: productionStatus(item.status),
      performance: String(number(item.total_produced))
    }))
  );
}

export async function getProductionPackages(): Promise<ProductionResponse<ProductionPackage>> {
  return response(
    (await productionRows('packages')).map((item) => ({
      id: number(item.id),
      code: text(item.code),
      trace: text(item.trace),
      productName: text(item.product_name),
      batchOrder: text(item.batch_order),
      warehouse: text(item.warehouse),
      quantity: number(item.quantity),
      status: productionStatus(item.status),
      label: text(item.label),
      date: text(item.date),
      type: text(item.type)
    }))
  );
}
