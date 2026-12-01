import type {
  CustomerCardAssignInput,
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse,
  MarketingCustomerOption
} from './customerCardTypes';
import { posRequest } from '@services/api/pos/posClient';
import { id, number, record, status, text, type PosRecord } from '@services/api/pos/posPayload';
import { marketingCollection, marketingRecord } from '../marketingPayload';

function customerCard(value: PosRecord): CustomerCardRecord {
  const bonusMethodValue = number(value.bonus_method, 1);
  const abilities = record(value.abilities);
  return {
    id: id(value.id),
    name: text(value.name),
    barcode: text(value.barcode),
    currentDebt: number(value.balance),
    bonusMethod: bonusMethodValue === 2 ? 2 : 1,
    bonusPercent: number(value.bonus_percent),
    phone: text(value.phone),
    email: text(value.email),
    status: status(value.status),
    note: text(value.notes ?? value.note),
    abilities: {
      assign: abilities.assign === true,
      issue: false,
      delete: abilities.delete === true
    }
  };
}

export async function getCustomerCards(): Promise<CustomerCardResponse> {
  const items = (await marketingCollection('api/v100/admin/customer-cards')).map(customerCard);
  return { success: true, items, total: items.length };
}

export async function getCustomerCard(cardId: number): Promise<CustomerCardRecord> {
  return customerCard(
    marketingRecord(await posRequest<unknown>(`api/v100/admin/customer-cards/${cardId}`))
  );
}

export async function createCustomerCard(values: CustomerCardInput): Promise<CustomerCardResponse> {
  await posRequest('api/v100/admin/customer-cards', {
    method: 'POST',
    body: JSON.stringify({
      type: 'customer_card',
      barcode: values.barcode,
      notes: values.note
    })
  });
  return getCustomerCards();
}

export async function getCustomerCardAssignmentOptions(): Promise<MarketingCustomerOption[]> {
  return (await marketingCollection('api/v100/admin/dropdown-customers'))
    .map((item) => ({ id: id(item.id), name: text(item.name ?? item.full_name) }))
    .filter((item) => item.id > 0 && item.name.length > 0);
}

export async function assignCustomerCard(
  cardId: number,
  values: CustomerCardAssignInput
): Promise<CustomerCardResponse> {
  await posRequest(`api/v100/admin/customer-cards/${cardId}/assign`, {
    method: 'POST',
    body: JSON.stringify({
      customer_id: values.customerId,
      bonus_method: values.bonusMethod,
      bonus_percent: values.bonusMethod === 1 ? values.bonusPercent : null,
      bonus_percent_tier_base:
        values.bonusMethod === 2 ? (values.bonusPercentTierBase ?? null) : null,
      tiers: values.bonusMethod === 2 ? values.tiers : [],
      notes: values.note || null
    })
  });
  return getCustomerCards();
}

export async function deleteCustomerCard(cardId: number): Promise<CustomerCardResponse> {
  await posRequest(`api/v100/admin/customer-cards/${cardId}`, { method: 'DELETE' });
  return getCustomerCards();
}
