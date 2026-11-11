import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse
} from './customerCardTypes';

const storageKey = 'nt-dashboard-marketing-customer-cards';
let memoryRecords: CustomerCardRecord[] = [];

function response(items: CustomerCardRecord[]): CustomerCardResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getCustomerCards(): Promise<CustomerCardResponse> {
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createCustomerCard(values: CustomerCardInput): Promise<CustomerCardResponse> {
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const id = memoryRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  memoryRecords = [
    {
      id,
      name: `Müştəri kartı ${id}`,
      barcode: values.barcode,
      currentDebt: 0,
      bonusMethod: 'Sabit bonus',
      status: 'active',
      note: values.note
    },
    ...memoryRecords
  ];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}
