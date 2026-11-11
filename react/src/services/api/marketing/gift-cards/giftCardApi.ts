import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { GiftCardInput, GiftCardRecord, GiftCardResponse } from './giftCardTypes';

const storageKey = 'nt-dashboard-marketing-gift-cards';
let memoryRecords: GiftCardRecord[] = [];

function response(items: GiftCardRecord[]): GiftCardResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getGiftCards(): Promise<GiftCardResponse> {
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createGiftCard(values: GiftCardInput): Promise<GiftCardResponse> {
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
