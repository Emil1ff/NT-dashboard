import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type { CouponInput, CouponRecord, CouponResponse } from './couponTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { id, number, rows, status, text, total } from '@services/api/pos/posPayload';

const storageKey = 'nt-dashboard-marketing-coupons';
let memoryRecords: CouponRecord[] = [];

function response(items: CouponRecord[]): CouponResponse {
  return { success: true, items: [...items], total: items.length };
}

export async function getCoupons(): Promise<CouponResponse> {
  if (isPosConfigured()) {
    const payload = await posRequest<unknown>('api/v100/admin/coupons');
    const items: CouponRecord[] = rows(payload).map((value) => ({
      id: id(value.id), bannerName: text(value.banner_url ?? value.banner) || null,
      title: text(value.title), code: text(value.code),
      discountType: value.discount_type === 'percent' ? 'percent' : 'amount',
      discount: number(value.discount), startDate: text(value.start_date), endDate: text(value.end_date),
      minimumPurchase: number(value.minimum_shopping), status: status(value.status)
    }));
    return { success: true, items, total: total(payload, items.length) };
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createCoupon(values: CouponInput): Promise<CouponResponse> {
  if (isPosConfigured()) {
    await posRequest('api/v100/admin/coupons', { method: 'POST', body: JSON.stringify({
      title: values.title, code: values.code, discount_type: values.discountType === 'percent' ? 'percent' : 'fixed',
      discount: values.discount, start_date: values.startDate || null, end_date: values.endDate || null,
      minimum_shopping: values.minimumPurchase, status: values.status
    }) });
    return getCoupons();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const id = memoryRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  memoryRecords = [{ id, ...values }, ...memoryRecords];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}
