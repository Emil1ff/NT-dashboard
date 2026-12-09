import type {
  CustomerCardAssignInput,
  CustomerCardAssignmentOptions,
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse
} from './customerCardTypes';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { posRequest } from '@services/api/pos/posClient';
import { id, number, record, status, text, type PosRecord } from '@services/api/pos/posPayload';
import { marketingRecord } from '../marketingPayload';

function customerCard(value: PosRecord): CustomerCardRecord {
  const bonusMethodValue = number(value.bonus_method, 1);
  const abilities = record(value.abilities);
  return {
    id: id(value.id),
    name: value.name === undefined ? undefined : text(value.name),
    barcode: text(value.barcode),
    currentDebt: value.balance == null ? undefined : number(value.balance),
    bonusMethod: value.bonus_method == null ? undefined : bonusMethodValue === 2 ? 2 : 1,
    bonusPercent: value.bonus_percent == null ? undefined : number(value.bonus_percent),
    phone: value.phone === undefined ? undefined : text(value.phone),
    email: value.email === undefined ? undefined : text(value.email),
    status: value.status === undefined ? undefined : status(value.status),
    note:
      value.notes === undefined && value.note === undefined
        ? undefined
        : text(value.notes ?? value.note),
    abilities: {
      view: abilities.view === true,
      assign: abilities.assign === true,
      issue: false,
      delete: abilities.delete === true
    }
  };
}

export async function getCustomerCards(options?: PosPageOptions): Promise<CustomerCardResponse> {
  const page = await posPage('api/v100/admin/customer-cards', options);
  return { success: true, items: page.items.map(customerCard), total: page.total };
}

export async function getCustomerCard(cardId: number): Promise<CustomerCardRecord> {
  return customerCard(
    marketingRecord(await posRequest<unknown>(`api/v100/admin/customer-cards/${cardId}`))
  );
}

export async function createCustomerCard(values: CustomerCardInput): Promise<void> {
  await posRequest('api/v100/admin/customer-cards', {
    method: 'POST',
    body: JSON.stringify({
      type: 'customer_card',
      barcode: values.barcode,
      notes: values.note
    })
  });
}

export function getCustomerCardAssignmentOptions(cardId: number, signal?: AbortSignal) {
  return posRequest<CustomerCardAssignmentOptions>(
    'api/v100/admin/customer-cards/' + cardId + '/assign',
    { signal }
  );
}

export async function assignCustomerCard(
  cardId: number,
  values: CustomerCardAssignInput
): Promise<void> {
  await posRequest(`api/v100/admin/customer-cards/${cardId}/assign`, {
    method: 'POST',
    body: JSON.stringify({
      customer_id: values.customerId,
      bonus_method: values.bonusMethod,
      bonus_percent: values.bonusPercent,
      bonus_percent_tier_base: values.bonusPercentTierBase,
      tiers: values.tiers,
      notes: values.note
    })
  });
}

export async function deleteCustomerCard(cardId: number): Promise<void> {
  await posRequest(`api/v100/admin/customer-cards/${cardId}`, { method: 'DELETE' });
}
