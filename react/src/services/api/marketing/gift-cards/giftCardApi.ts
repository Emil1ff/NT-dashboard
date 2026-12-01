import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { GiftCardInput, GiftCardRecord, GiftCardResponse } from './giftCardTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { id, number, rows, status, text, total } from '@services/api/pos/posPayload';

const storageKey = 'nt-dashboard-marketing-gift-cards';
let memoryRecords: GiftCardRecord[] = [];

function response(items: GiftCardRecord[]): GiftCardResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getGiftCards(): Promise<GiftCardResponse> {
  if (isPosConfigured()) {
    const payload = await posRequest<unknown>('api/v100/admin/gift-cards');
    const items: GiftCardRecord[] = rows(payload).map((value) => ({
      id: id(value.id), barcode: text(value.barcode), initialAmount: number(value.initial_amount),
      currentDebt: number(value.balance), status: status(value.status), note: text(value.notes ?? value.note)
    }));
    return { success: true, items, total: total(payload, items.length) };
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createGiftCard(values: GiftCardInput): Promise<GiftCardResponse> {
  if (isPosConfigured()) {
    await posRequest('api/v100/admin/gift-cards', { method: 'POST', body: JSON.stringify({
      type: 'gift_card', barcode: values.barcode, notes: values.note
    }) });
    return getGiftCards();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const id = memoryRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  memoryRecords = [
    {
      id,
      barcode: values.barcode,
      initialAmount: 0,
      currentDebt: 0,
      status: 'active',
      note: values.note
    },
    ...memoryRecords
  ];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}
