import { getWarehouseTransfers } from './transfers/warehouseTransferApi';
import type { LookupPageLoader } from '@shared/lib/lookupPage';
import type {
  UpdateWarehouseRequest,
  WarehouseDataResponse,
  WarehouseDeleteResponse,
  WarehouseInput,
  WarehouseResponse
} from './warehouseTypes';
import { posRequest } from '@services/api/pos/posClient';
import {
  nameLookupQuery,
  posCollection,
  posPage,
  type PosPageOptions
} from '@services/api/pos/posCollection';
import {
  id,
  number,
  relationName,
  requiredId,
  requiredText,
  status,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';

function posWarehouse(item: PosRecord): import('./warehouseTypes').Warehouse {
  return {
    id: requiredId(item.id, 'Warehouse'),
    name: requiredText(item.name, 'Warehouse'),
    email: text(item.email),
    phone: text(item.phone),
    company: text(item.company_name),
    addressLine1: text(item.address_1),
    addressLine2: text(item.address_2),
    stores: Array.isArray(item.stores)
      ? item.stores.map(relationName).filter(Boolean).join(', ')
      : text(item.stores),
    barcode: text(item.barcode),
    priority: number(item.priority),
    isMain: Boolean(item.is_default),
    status: status(item.status),
    createdAt: text(item.created_at)
  };
}

async function resolveStoreIds(value: string): Promise<number[]> {
  const requestedStores = value
    .split(',')
    .map((store) => store.trim())
    .filter(Boolean);
  if (requestedStores.length === 0) return [];
  const stores = await posCollection('api/v100/admin/stores');
  return requestedStores.map((requestedStore) => {
    if (/^\d+$/.test(requestedStore)) return Number(requestedStore);
    const normalizedStore = requestedStore.toLocaleLowerCase();
    const store = stores.find((item) =>
      [item.name, item.code].some(
        (candidate) => text(candidate).trim().toLocaleLowerCase() === normalizedStore
      )
    );
    if (!store) throw new Error(`POS store was not found: ${requestedStore}`);
    return id(store.id);
  });
}

async function warehouseBody(values: UpdateWarehouseRequest['values']) {
  return {
    name: values.name,
    email: values.email || null,
    phone: values.phone || null,
    company_name: values.company || null,
    address_1: values.addressLine1 || null,
    address_2: values.addressLine2 || null,
    priority: values.priority,
    is_default: values.isMain,
    status: values.status,
    barcode: values.barcode,
    stores: await resolveStoreIds(values.stores)
  };
}

export async function getWarehouses(options?: PosPageOptions) {
  const page = await posPage('api/v100/admin/warehouses', options);
  return { items: page.items.map(posWarehouse), total: page.total };
}

export async function getWarehouseData(): Promise<WarehouseDataResponse> {
  const [warehouses, transfers] = await Promise.all([getWarehouses(), getWarehouseTransfers()]);
  return {
    success: true,
    message: 'Warehouse data loaded',
    warehouses: warehouses.items,
    transfers: transfers.items
  };
}

export const loadWarehousePage: LookupPageLoader = async ({ search, page, signal }) => {
  const result = await posPage('api/v100/admin/warehouses', {
    page,
    signal,
    query: { ...nameLookupQuery(search), lookup: true }
  });
  return {
    options: result.items.flatMap((item) => {
      const name = text(item.name).trim();
      return id(item.id) > 0 && name ? [{ value: text(item.id), label: name }] : [];
    }),
    lastPage: result.lastPage
  };
};

export async function getWarehouse(id: number): Promise<WarehouseResponse> {
  const item = await posRequest<PosRecord>(`api/v100/admin/warehouses/${id}`);
  return {
    success: true,
    message: 'Warehouse loaded',
    warehouse: posWarehouse(item)
  };
}

export async function createWarehouse(values: WarehouseInput): Promise<WarehouseResponse> {
  return posRequest<PosRecord>('api/v100/admin/warehouses', {
    method: 'POST',
    body: JSON.stringify(await warehouseBody(values))
  }).then((item) => ({
    success: true,
    message: 'Warehouse created',
    warehouse: posWarehouse(item)
  }));
}

export async function updateWarehouse({
  id,
  values
}: UpdateWarehouseRequest): Promise<WarehouseResponse> {
  return posRequest<PosRecord>(`api/v100/admin/warehouses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(await warehouseBody(values))
  }).then((item) => ({
    success: true,
    message: 'Warehouse updated',
    warehouse: posWarehouse(item)
  }));
}

export function deleteWarehouse(id: number): Promise<WarehouseDeleteResponse> {
  return posRequest(`api/v100/admin/warehouses/${id}`, { method: 'DELETE' }).then(() => ({
    success: true,
    message: 'Warehouse deleted',
    id
  }));
}
