import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { CouponInput, CouponRecord, CouponResponse } from './couponTypes';

const storageKey = 'nt-dashboard-marketing-coupons';
let memoryRecords: CouponRecord[] = [];

function response(items: CouponRecord[]): CouponResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getCoupons(): Promise<CouponResponse> {
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createCoupon(values: CouponInput): Promise<CouponResponse> {
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const id = memoryRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  memoryRecords = [{ id, ...values }, ...memoryRecords];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}
