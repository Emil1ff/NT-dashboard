import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  Warehouse,
  WarehouseDataResponse,
  WarehouseDeleteResponse,
  WarehouseInput,
  WarehouseResponse,
  WarehouseTransfer
} from './warehouseTypes';

const WAREHOUSE_STORAGE_KEY = 'nt_dashboard_warehouses';
const TRANSFER_STORAGE_KEY = 'nt_dashboard_warehouse_transfers';

const initialWarehouses: Warehouse[] = [
  {
    id: 1,
    name: 'Default Warehouse',
    email: 'default@email.com',
    phone: '12345678',
    company: 'Default Company',
    addressLine1: '',
    addressLine2: '',
    stores: 'Default Store',
    barcode: '1793860901',
    priority: 1,
    isMain: true,
    status: 'active',
    createdAt: new Date(Date.UTC(2026, 0, 1)).toISOString()
  },
  {
    id: 2,
    name: 'Mərkəzi Texnologiya Anbarı',
    email: 'anbar@demo-tech.az',
    phone: '+994124040404',
    company: 'Demo Tech MMC',
    addressLine1: 'Bakı şəhəri, Nərimanov rayonu, Ağa Nemətulla küçəsi 45',
    addressLine2: '',
    stores: 'Default Store',
    barcode: '1793860902',
    priority: 10,
    isMain: false,
    status: 'active',
    createdAt: new Date(Date.UTC(2026, 0, 2)).toISOString()
  }
];

const initialTransfers: WarehouseTransfer[] = [];
const warehouseRecords = readLocalRecords(WAREHOUSE_STORAGE_KEY, initialWarehouses);
const transferRecords = readLocalRecords(TRANSFER_STORAGE_KEY, initialTransfers);

export async function getWarehouseDataRecords(): Promise<WarehouseDataResponse> {
  return {
    success: true,
    message: 'Warehouse data loaded',
    warehouses: warehouseRecords.map((warehouse) => ({ ...warehouse })),
    transfers: transferRecords.map((transfer) => ({ ...transfer }))
  };
}

export async function createWarehouseRecord(values: WarehouseInput): Promise<WarehouseResponse> {
  if (values.isMain) warehouseRecords.forEach((warehouse) => (warehouse.isMain = false));
  const warehouse: Warehouse = {
    ...values,
    id: warehouseRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1,
    createdAt: new Date().toISOString()
  };
  warehouseRecords.unshift(warehouse);
  saveLocalRecords(WAREHOUSE_STORAGE_KEY, warehouseRecords);
  return { success: true, message: 'Warehouse created', warehouse: { ...warehouse } };
}

export async function updateWarehouseRecord(
  id: number,
  values: WarehouseInput
): Promise<WarehouseResponse> {
  const index = warehouseRecords.findIndex((warehouse) => warehouse.id === id);
  if (index === -1) return { success: false, message: 'Warehouse not found' };
  if (values.isMain) {
    warehouseRecords.forEach((warehouse) => {
      if (warehouse.id !== id) warehouse.isMain = false;
    });
  }
  const warehouse: Warehouse = { ...warehouseRecords[index], ...values, id };
  warehouseRecords[index] = warehouse;
  saveLocalRecords(WAREHOUSE_STORAGE_KEY, warehouseRecords);
  return { success: true, message: 'Warehouse updated', warehouse: { ...warehouse } };
}

export async function deleteWarehouseRecord(id: number): Promise<WarehouseDeleteResponse> {
  const index = warehouseRecords.findIndex((warehouse) => warehouse.id === id);
  if (index === -1) return { success: false, message: 'Warehouse not found', id };
  warehouseRecords.splice(index, 1);
  saveLocalRecords(WAREHOUSE_STORAGE_KEY, warehouseRecords);
  return { success: true, message: 'Warehouse deleted', id };
}
