import type {
  GiftCardInput,
  GiftCardIssueInput,
  GiftCardRecord,
  GiftCardResponse
} from './giftCardTypes';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { posRequest } from '@services/api/pos/posClient';
import { id, number, record, text, type PosRecord } from '@services/api/pos/posPayload';
import { marketingRecord } from '../marketingPayload';

function giftCard(value: PosRecord): GiftCardRecord {
  const cardStatus = text(value.status);
  const abilities = record(value.abilities);
  return {
    id: id(value.id),
    barcode: text(value.barcode),
    initialAmount: value.initial_amount == null ? undefined : number(value.initial_amount),
    currentDebt: value.balance == null ? undefined : number(value.balance),
    name: value.name === undefined ? undefined : text(value.name),
    phone: value.phone === undefined ? undefined : text(value.phone),
    email: value.email === undefined ? undefined : text(value.email),
    status:
      cardStatus === 'inactive' || cardStatus === 'blank' || cardStatus === 'active'
        ? cardStatus
        : undefined,
    note:
      value.notes === undefined && value.note === undefined
        ? undefined
        : text(value.notes ?? value.note),
    abilities: {
      view: abilities.view === true,
      assign: false,
      issue: abilities.issue === true,
      delete: abilities.delete === true
    }
  };
}

export async function getGiftCards(options?: PosPageOptions): Promise<GiftCardResponse> {
  const page = await posPage('api/v100/admin/gift-cards', options);
  return { success: true, items: page.items.map(giftCard), total: page.total };
}

export async function getGiftCard(cardId: number): Promise<GiftCardRecord> {
  return giftCard(
    marketingRecord(await posRequest<unknown>(`api/v100/admin/gift-cards/${cardId}`))
  );
}

export async function createGiftCard(values: GiftCardInput): Promise<void> {
  await posRequest('api/v100/admin/gift-cards', {
    method: 'POST',
    body: JSON.stringify({
      type: 'gift_card',
      barcode: values.barcode,
      notes: values.note
    })
  });
}

export function getGiftCardIssueOptions(cardId: number, signal?: AbortSignal) {
  return posRequest<{ notes?: string | null }>('api/v100/admin/gift-cards/' + cardId + '/issue', {
    signal
  });
}

export async function issueGiftCard(cardId: number, values: GiftCardIssueInput): Promise<void> {
  await posRequest(`api/v100/admin/gift-cards/${cardId}/issue`, {
    method: 'POST',
    body: JSON.stringify({
      customer_id: values.customerId,
      issue_amount: values.issueAmount,
      payment_type: values.paymentType,
      payment_date: values.paymentDate,
      bank_info:
        values.paymentType === 'bank'
          ? {
              ac_no: values.bankAccountNumber,
              t_no: values.bankTransactionNumber,
              date: values.bankDate
            }
          : undefined,
      notes: values.note
    })
  });
}

export async function deleteGiftCard(cardId: number): Promise<void> {
  await posRequest(`api/v100/admin/gift-cards/${cardId}`, { method: 'DELETE' });
}
