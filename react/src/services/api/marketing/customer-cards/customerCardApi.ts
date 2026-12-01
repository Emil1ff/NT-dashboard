import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse
} from './customerCardTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { id, number, rows, status, text, total } from '@services/api/pos/posPayload';

const storageKey = 'nt-dashboard-marketing-customer-cards';
let memoryRecords: CustomerCardRecord[] = [];

function response(items: CustomerCardRecord[]): CustomerCardResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getCustomerCards(): Promise<CustomerCardResponse> {
  if (isPosConfigured()) {
    const payload = await posRequest<unknown>('api/v100/admin/customer-cards');
    const items: CustomerCardRecord[] = rows(payload).map((value) => ({
      id: id(value.id), name: text(value.name), barcode: text(value.barcode),
      currentDebt: number(value.balance), bonusMethod: text(value.bonus_method),
      status: status(value.status), note: text(value.notes ?? value.note)
    }));
    return { success: true, items, total: total(payload, items.length) };
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createCustomerCard(values: CustomerCardInput): Promise<CustomerCardResponse> {
  if (isPosConfigured()) {
    await posRequest('api/v100/admin/customer-cards', { method: 'POST', body: JSON.stringify({
      type: 'customer_card', barcode: values.barcode, notes: values.note
    }) });
    return getCustomerCards();
  }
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
