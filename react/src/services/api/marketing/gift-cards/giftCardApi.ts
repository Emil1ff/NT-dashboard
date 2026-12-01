import type {
  GiftCardInput,
  GiftCardIssueInput,
  GiftCardRecord,
  GiftCardResponse,
  GiftCardCustomerOption
} from './giftCardTypes';
import { posRequest } from '@services/api/pos/posClient';
import { id, number, record, text, type PosRecord } from '@services/api/pos/posPayload';
import { marketingCollection, marketingRecord } from '../marketingPayload';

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
  const items = (await marketingCollection('api/v100/admin/gift-cards')).map(giftCard);
  return { success: true, items, total: items.length };
}

export async function getGiftCard(cardId: number): Promise<GiftCardRecord> {
  return giftCard(
    marketingRecord(await posRequest<unknown>(`api/v100/admin/gift-cards/${cardId}`))
  );
}

export async function createGiftCard(values: GiftCardInput): Promise<GiftCardResponse> {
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

export async function getGiftCardIssueCustomers(): Promise<GiftCardCustomerOption[]> {
  return (await marketingCollection('api/v100/admin/dropdown-customers'))
    .map((item) => ({ id: id(item.id), name: text(item.name ?? item.full_name) }))
    .filter((item) => item.id > 0 && item.name.length > 0);
}

export async function issueGiftCard(
  cardId: number,
  values: GiftCardIssueInput
): Promise<GiftCardResponse> {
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

export async function deleteGiftCard(cardId: number): Promise<GiftCardResponse> {
  await posRequest(`api/v100/admin/gift-cards/${cardId}`, { method: 'DELETE' });
  return getGiftCards();
}
