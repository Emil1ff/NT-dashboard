import { apiDelete, apiPost, apiUpdate } from '@services/api/core/apiClient';
import { PosApiError } from '@services/api/pos/posClient';
import { posCollection, posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import {
  id,
  record,
  relationName,
  status,
  text,
  type PosRecord
} from '@services/api/pos/posPayload';
import type { ManagementOption, ManagementRecord, ManagementStoreData } from '../managementTypes';

const endpoint = 'api/v100/admin/stores';

function relationValue(value: unknown, options: ManagementOption[]): string {
  const relationId = id(record(value).id ?? value);
  if (relationId > 0) return String(relationId);
  const name = relationName(value).trim().toLocaleLowerCase();
  return options.find((option) => option.label.trim().toLocaleLowerCase() === name)?.value ?? '';
}

function managementOption(item: PosRecord): ManagementOption | null {
  const optionId = id(item.id);
  const label = text(item.name).trim();
  return optionId > 0 && label ? { value: String(optionId), label } : null;
}

function hasField(item: PosRecord, ...keys: string[]): boolean {
  return keys.some((key) => Object.prototype.hasOwnProperty.call(item, key));
}

async function optionalOptions(
  path: string,
  label: string
): Promise<{ items: PosRecord[]; warning?: string }> {
  try {
    return { items: await posCollection(path) };
  } catch (error) {
    if (error instanceof PosApiError && error.statusCode === 403) {
      return { items: [], warning: `${label}: ${error.message}` };
    }
    throw error;
  }
}

type StoreOptionsRequest = { includeUsers?: boolean; includeWarehouses?: boolean };

export async function getManagementStoreOptions(accessOptions: StoreOptionsRequest = {}) {
  const [usersResult, warehousesResult] = await Promise.all([
    accessOptions.includeUsers === false
      ? Promise.resolve<{ items: PosRecord[]; warning?: string }>({ items: [] })
      : optionalOptions('api/v100/admin/users', 'İstifadəçi seçimləri'),
    accessOptions.includeWarehouses === false
      ? Promise.resolve<{ items: PosRecord[]; warning?: string }>({ items: [] })
      : optionalOptions('api/v100/admin/warehouses', 'Anbar seçimləri')
  ]);
  const userOptions = usersResult.items
    .map(managementOption)
    .filter((option): option is ManagementOption => option !== null);
  const warehouseOptions = warehousesResult.items
    .map(managementOption)
    .filter((option): option is ManagementOption => option !== null);
  const options = { managers: userOptions, cashiers: userOptions, warehouses: warehouseOptions };
  return {
    options,
    warnings: [usersResult.warning, warehousesResult.warning].filter((warning): warning is string =>
      Boolean(warning)
    )
  };
}

export async function getManagementStores(
  accessOptions: StoreOptionsRequest = {},
  request: PosPageOptions = { perPage: 100 },
  form?: Awaited<ReturnType<typeof getManagementStoreOptions>>
): Promise<ManagementStoreData> {
  const [{ items: stores, total }, { options, warnings }] = await Promise.all([
    posPage(endpoint, request),
    form ?? getManagementStoreOptions(accessOptions)
  ]);
  const records = stores
    .map((item): ManagementRecord | null => {
      const storeId = id(item.id);
      if (storeId <= 0) return null;
      const manager = relationValue(item.manager_user_id ?? item.manager, options.managers);
      const cashier = relationValue(item.cashier_user_id ?? item.cashier, options.cashiers);
      const warehouse = relationValue(
        item.default_warehouse_id ?? item.default_warehouse,
        options.warehouses
      );
      const managerVisible = hasField(item, 'manager_user_id', 'manager');
      const cashierVisible = hasField(item, 'cashier_user_id', 'cashier');
      const warehouseVisible = hasField(item, 'default_warehouse_id', 'default_warehouse');
      return {
        id: String(storeId),
        code: text(item.code),
        name: text(item.name),
        address: text(item.address, '—') || '—',
        phone: text(item.phone),
        manager,
        cashier,
        warehouse,
        preserveCode: hasField(item, 'code') ? '' : 'true',
        preserveAddress: hasField(item, 'address') ? '' : 'true',
        preservePhone: hasField(item, 'phone') ? '' : 'true',
        preserveManager:
          !managerVisible || (relationName(item.manager_user_id ?? item.manager) && !manager)
            ? 'true'
            : '',
        preserveCashier:
          !cashierVisible || (relationName(item.cashier_user_id ?? item.cashier) && !cashier)
            ? 'true'
            : '',
        preserveWarehouse:
          !warehouseVisible ||
          (relationName(item.default_warehouse_id ?? item.default_warehouse) && !warehouse)
            ? 'true'
            : '',
        preserveStatus: hasField(item, 'status') ? '' : 'true',
        preserveReturnCodeRequired: hasField(item, 'return_code_enabled') ? '' : 'true',
        status: hasField(item, 'status') ? status(item.status) : '',
        returnCodeRequired:
          item.return_code_enabled === true ||
          item.return_code_enabled === 1 ||
          item.return_code_enabled === '1'
            ? 'true'
            : 'false'
      };
    })
    .filter((store): store is ManagementRecord => store !== null);
  return {
    records,
    total,
    options,
    warnings
  };
}

function nullableId(value: string): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function saveManagementStore(
  store: Omit<ManagementRecord, 'id'>,
  storeId?: string
): Promise<void> {
  const body: Record<string, unknown> = {};
  if (store.preserveName !== 'true') body.name = store.name.trim();
  if (store.preserveCode !== 'true') body.code = store.code?.trim() || null;
  if (store.preserveAddress !== 'true')
    body.address = store.address && store.address !== '—' ? store.address.trim() : null;
  if (store.preservePhone !== 'true') body.phone = store.phone?.trim() || null;
  if (store.preserveStatus !== 'true') body.status = store.status === 'active';
  if (store.preserveReturnCodeRequired !== 'true')
    body.return_code_enabled = store.returnCodeRequired === 'true';
  if (store.manager || store.preserveManager !== 'true')
    body.manager_user_id = nullableId(store.manager);
  if (store.cashier || store.preserveCashier !== 'true')
    body.cashier_user_id = nullableId(store.cashier);
  if (store.warehouse || store.preserveWarehouse !== 'true')
    body.default_warehouse_id = nullableId(store.warehouse);
  if (store.returnCode) body.return_code = store.returnCode;
  if (store.currentPassword) body.current_password = store.currentPassword;

  if (storeId) await apiUpdate<PosRecord>(`${endpoint}/${storeId}`, body);
  else await apiPost<PosRecord>(endpoint, body);
}

export async function deleteManagementStore(storeId: string): Promise<void> {
  await apiDelete(`${endpoint}/${storeId}`);
}
