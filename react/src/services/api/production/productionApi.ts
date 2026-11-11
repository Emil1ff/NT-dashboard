import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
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

export async function getProductionOrders(): Promise<ProductionResponse<ProductionOrder>> {
  return response(readLocalRecords<ProductionOrder>(orderStorageKey, []));
}

export async function createProductionOrder(
  values: ProductionOrderInput
): Promise<ProductionResponse<ProductionOrder>> {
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
  return response([]);
}

export async function getProductionStockReceipts(): Promise<
  ProductionResponse<ProductionStockReceipt>
> {
  return response([]);
}

export async function getProductionDevices(): Promise<ProductionResponse<ProductionDevice>> {
  return response([]);
}

export async function getProductionPackages(): Promise<ProductionResponse<ProductionPackage>> {
  return response([]);
}
