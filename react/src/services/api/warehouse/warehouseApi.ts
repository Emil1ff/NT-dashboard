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
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, number, relationName, status, text, type PosRecord } from '@services/api/pos/posPayload';

function posWarehouse(item: PosRecord): import('./warehouseTypes').Warehouse {
  return {
    id: id(item.id), name: text(item.name), email: text(item.email), phone: text(item.phone),
    company: text(item.company_name), addressLine1: text(item.address_1),
    addressLine2: text(item.address_2), stores: Array.isArray(item.stores)
      ? item.stores.map(relationName).filter(Boolean).join(', ') : text(item.stores),
    barcode: text(item.barcode), priority: number(item.priority), isMain: Boolean(item.is_default),
    status: status(item.status), createdAt: text(item.created_at)
  };
}

function warehouseBody(values: WarehouseInput) {
  return { name: values.name, email: values.email || null, phone: values.phone || null,
    company_name: values.company || null, address_1: values.addressLine1 || null,
    address_2: values.addressLine2 || null, priority: values.priority,
    is_default: values.isMain, status: values.status };
}

export function getWarehouseData(): Promise<WarehouseDataResponse> {
  if (isPosConfigured()) return Promise.all([
    posCollection('api/v100/admin/warehouses'),
    posCollection('api/v100/admin/warehouse-transfers')
  ]).then(([warehouses, transfers]) => ({
    success: true, message: 'Warehouse data loaded', warehouses: warehouses.map(posWarehouse),
    transfers: transfers.map((item) => ({
      id: id(item.id), date: text(item.date), type: text(item.transfer_type),
      sourceWarehouse: relationName(item.from_warehouse),
      destinationWarehouse: relationName(item.to_warehouse),
      status: item.status === 'completed' || item.status === 'cancelled' ? item.status : 'pending',
      createdBy: relationName(item.creator)
    }))
  }));
  return getWarehouseDataRecords();
}

export function createWarehouse(values: WarehouseInput): Promise<WarehouseResponse> {
  if (isPosConfigured()) return posRequest<PosRecord>('api/v100/admin/warehouses', {
    method: 'POST', body: JSON.stringify(warehouseBody(values))
  }).then((item) => ({ success: true, message: 'Warehouse created', warehouse: posWarehouse(item) }));
  return createWarehouseRecord(values);
}

export function updateWarehouse({
  id,
  values
}: UpdateWarehouseRequest): Promise<WarehouseResponse> {
  if (isPosConfigured()) return posRequest<PosRecord>(`api/v100/admin/warehouses/${id}`, {
    method: 'PUT', body: JSON.stringify(warehouseBody(values))
  }).then((item) => ({ success: true, message: 'Warehouse updated', warehouse: posWarehouse(item) }));
  return updateWarehouseRecord(id, values);
}

export function deleteWarehouse(id: number): Promise<WarehouseDeleteResponse> {
  if (isPosConfigured()) return posRequest(`api/v100/admin/warehouses/${id}`, { method: 'DELETE' })
    .then(() => ({ success: true, message: 'Warehouse deleted', id }));
  return deleteWarehouseRecord(id);
}
