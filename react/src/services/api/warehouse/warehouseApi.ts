import {
  createWarehouseRecord,
  deleteWarehouseRecord,
  getWarehouseDataRecords,
  updateWarehouseRecord
} from './warehouseMock';
import type {
  UpdateWarehouseRequest,
  WarehouseDataResponse,
  WarehouseDeleteResponse,
  WarehouseInput,
  WarehouseResponse
} from './warehouseTypes';

export function getWarehouseData(): Promise<WarehouseDataResponse> {
  return getWarehouseDataRecords();
}

export function createWarehouse(values: WarehouseInput): Promise<WarehouseResponse> {
  return createWarehouseRecord(values);
}

export function updateWarehouse({
  id,
  values
}: UpdateWarehouseRequest): Promise<WarehouseResponse> {
  return updateWarehouseRecord(id, values);
}

export function deleteWarehouse(id: number): Promise<WarehouseDeleteResponse> {
  return deleteWarehouseRecord(id);
}
