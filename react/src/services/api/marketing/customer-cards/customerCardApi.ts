import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CustomerCardAssignInput,
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse,
  MarketingCustomerOption
} from './customerCardTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import {
  id,
  number,
  record,
  rows,
  status,
  text,
  total,
  type PosRecord
} from '@services/api/pos/posPayload';
import { posCollection } from '@services/api/pos/posCollection';

const storageKey = 'nt-dashboard-marketing-customer-cards';
let memoryRecords: CustomerCardRecord[] = [];

function response(items: CustomerCardRecord[]): CustomerCardResponse {
  return { success: true, items: [...items], total: items.length };
}

function customerCard(value: PosRecord): CustomerCardRecord {
  const bonusMethodValue = number(value.bonus_method, 1);
  const abilities = record(value.abilities);
  return {
    id: id(value.id),
    name: text(value.name),
    barcode: text(value.barcode),
    currentDebt: number(value.balance),
    bonusMethod: bonusMethodValue === 2 ? 'Mərhələli bonus' : 'Sabit bonus',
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
  if (isPosConfigured()) {
    const payload = await posRequest<unknown>('api/v100/admin/customer-cards');
    const items = rows(payload).map(customerCard);
    return { success: true, items, total: total(payload, items.length) };
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function getCustomerCard(cardId: number): Promise<CustomerCardRecord> {
  if (isPosConfigured()) {
    return customerCard(
      record(await posRequest<unknown>(`api/v100/admin/customer-cards/${cardId}`))
    );
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const card = memoryRecords.find((item) => item.id === cardId);
  if (!card) throw new Error('Customer card not found');
  return { ...card };
}

export async function createCustomerCard(values: CustomerCardInput): Promise<CustomerCardResponse> {
  if (isPosConfigured()) {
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
      note: values.note,
      abilities: { assign: true, issue: false, delete: true }
    },
    ...memoryRecords
  ];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function getCustomerCardAssignmentOptions(): Promise<MarketingCustomerOption[]> {
  if (!isPosConfigured()) return [];
  return (await posCollection('api/v100/admin/dropdown-customers'))
    .map((item) => ({ id: id(item.id), name: text(item.name) }))
    .filter((item) => item.id > 0 && item.name.length > 0);
}

export async function assignCustomerCard(
  cardId: number,
  values: CustomerCardAssignInput
): Promise<CustomerCardResponse> {
  if (isPosConfigured()) {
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
  memoryRecords = readLocalRecords(storageKey, memoryRecords).map((card) =>
    card.id === cardId
      ? {
          ...card,
          bonusMethod: values.bonusMethod === 2 ? 'Mərhələli bonus' : 'Sabit bonus',
          bonusPercent: values.bonusPercent,
          note: values.note,
          abilities: { ...card.abilities, assign: false }
        }
      : card
  );
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function deleteCustomerCard(cardId: number): Promise<CustomerCardResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/customer-cards/${cardId}`, { method: 'DELETE' });
    return getCustomerCards();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords).filter((card) => card.id !== cardId);
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}
