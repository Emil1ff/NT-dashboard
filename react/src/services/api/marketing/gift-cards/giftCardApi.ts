import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  GiftCardInput,
  GiftCardIssueInput,
  GiftCardRecord,
  GiftCardResponse,
  GiftCardCustomerOption
} from './giftCardTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import {
  id,
  number,
  record,
  rows,
  text,
  total,
  type PosRecord
} from '@services/api/pos/posPayload';

const storageKey = 'nt-dashboard-marketing-gift-cards';
let memoryRecords: GiftCardRecord[] = [];

function response(items: GiftCardRecord[]): GiftCardResponse {
  return { success: true, items: [...items], total: items.length };
}

function giftCard(value: PosRecord): GiftCardRecord {
  const cardStatus = text(value.status);
  const abilities = record(value.abilities);
  return {
    id: id(value.id),
    barcode: text(value.barcode),
    initialAmount: number(value.initial_amount),
    currentDebt: number(value.balance),
    name: text(value.name),
    phone: text(value.phone),
    email: text(value.email),
    status: cardStatus === 'inactive' || cardStatus === 'blank' ? cardStatus : 'active',
    note: text(value.notes ?? value.note),
    abilities: {
      assign: false,
      issue: abilities.issue === true,
      delete: abilities.delete === true
    }
  };
}

export async function getGiftCards(): Promise<GiftCardResponse> {
  if (isPosConfigured()) {
    const payload = await posRequest<unknown>('api/v100/admin/gift-cards');
    const items = rows(payload).map(giftCard);
    return { success: true, items, total: total(payload, items.length) };
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function getGiftCard(cardId: number): Promise<GiftCardRecord> {
  if (isPosConfigured()) {
    return giftCard(record(await posRequest<unknown>(`api/v100/admin/gift-cards/${cardId}`)));
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const card = memoryRecords.find((item) => item.id === cardId);
  if (!card) throw new Error('Gift card not found');
  return { ...card };
}

export async function createGiftCard(values: GiftCardInput): Promise<GiftCardResponse> {
  if (isPosConfigured()) {
    await posRequest('api/v100/admin/gift-cards', {
      method: 'POST',
      body: JSON.stringify({
        type: 'gift_card',
        barcode: values.barcode,
        notes: values.note
      })
    });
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
      note: values.note,
      abilities: { assign: false, issue: true, delete: true }
    },
    ...memoryRecords
  ];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function getGiftCardIssueCustomers(): Promise<GiftCardCustomerOption[]> {
  if (!isPosConfigured()) return [];
  const payload = await posRequest<unknown>('api/v100/admin/dropdown-customers');
  return rows(payload)
    .map((item) => ({ id: id(item.id), name: text(item.name) }))
    .filter((item) => item.id > 0 && item.name.length > 0);
}

export async function issueGiftCard(
  cardId: number,
  values: GiftCardIssueInput
): Promise<GiftCardResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/gift-cards/${cardId}/issue`, {
      method: 'POST',
      body: JSON.stringify({
        customer_id: values.customerId || null,
        issue_amount: values.issueAmount,
        payment_type: values.paymentType,
        payment_date: values.paymentDate || null,
        bank_info:
          values.paymentType === 'bank'
            ? {
                ac_no: values.bankAccountNumber,
                t_no: values.bankTransactionNumber,
                date: values.bankDate
              }
            : {},
        notes: values.note || null
      })
    });
    return getGiftCards();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords).map((card) =>
    card.id === cardId
      ? {
          ...card,
          initialAmount: values.issueAmount,
          currentDebt: values.issueAmount,
          status: 'active' as const,
          note: values.note,
          abilities: { ...card.abilities, issue: false }
        }
      : card
  );
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function deleteGiftCard(cardId: number): Promise<GiftCardResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/gift-cards/${cardId}`, { method: 'DELETE' });
    return getGiftCards();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords).filter((card) => card.id !== cardId);
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}
