import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CouponInput,
  CouponRecord,
  MarketingCardInput,
  MarketingCardKind,
  MarketingCardRecord,
  MarketingResponse
} from './marketingTypes';

const couponKey = 'nt-dashboard-marketing-coupons';
const cardKey = (kind: MarketingCardKind) => `nt-dashboard-marketing-${kind}-cards`;
let couponMemory: CouponRecord[] = [];
const cardMemory: Record<MarketingCardKind, MarketingCardRecord[]> = {
  customer: [],
  gift: []
};

function response<T>(items: T[]): MarketingResponse<T> {
  return { success: true, items: [...items], total: items.length };
}

export async function getCoupons(): Promise<MarketingResponse<CouponRecord>> {
  couponMemory = readLocalRecords(couponKey, couponMemory);
  return response(couponMemory);
}

export async function createCoupon(
  values: CouponInput
): Promise<MarketingResponse<CouponRecord>> {
  couponMemory = readLocalRecords(couponKey, couponMemory);
  const id = couponMemory.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  couponMemory = [{ id, ...values }, ...couponMemory];
  saveLocalRecords(couponKey, couponMemory);
  return response(couponMemory);
}

export async function getMarketingCards(
  kind: MarketingCardKind
): Promise<MarketingResponse<MarketingCardRecord>> {
  cardMemory[kind] = readLocalRecords(cardKey(kind), cardMemory[kind]);
  return response(cardMemory[kind]);
}

export async function createMarketingCard(
  kind: MarketingCardKind,
  values: MarketingCardInput
): Promise<MarketingResponse<MarketingCardRecord>> {
  const records = readLocalRecords(cardKey(kind), cardMemory[kind]);
  const id = records.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  const record: MarketingCardRecord = {
    id,
    kind,
    name: kind === 'customer' ? `Müştəri kartı ${id}` : '',
    barcode: values.barcode,
    initialAmount: 0,
    currentDebt: 0,
    bonusMethod: kind === 'customer' ? 'Sabit bonus' : '',
    status: 'active',
    note: values.note
  };
  cardMemory[kind] = [record, ...records];
  saveLocalRecords(cardKey(kind), cardMemory[kind]);
  return response(cardMemory[kind]);
}
