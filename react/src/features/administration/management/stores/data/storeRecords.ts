import {
  deleteManagementStore,
  getManagementStores,
  saveManagementStore
} from '@services/api/management/managementApi';

export interface StoreRecord {
  id: string;
  [key: string]: string;
}

export interface StoreFormOption {
  value: string;
  label: string;
}

export interface StoreFormOptions {
  managers: StoreFormOption[];
  cashiers: StoreFormOption[];
  warehouses: StoreFormOption[];
}

export interface StoreManagementData {
  records: StoreRecord[];
  total: number;
  options: StoreFormOptions;
  warnings: string[];
}

export async function loadStoreManagementData(options?: {
  includeUsers?: boolean;
  includeWarehouses?: boolean;
}): Promise<StoreManagementData> {
  return getManagementStores(options);
}

export async function saveStoreRecord(
  store: Omit<StoreRecord, 'id'>,
  storeId?: string
): Promise<void> {
  await saveManagementStore(store, storeId);
}

export async function removeStoreRecord(storeId: string): Promise<void> {
  await deleteManagementStore(storeId);
}
