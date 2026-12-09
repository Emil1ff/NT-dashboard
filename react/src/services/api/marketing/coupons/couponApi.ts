import type {
  CouponInput,
  CouponProductAssignment,
  CouponProductDetails,
  CouponRecord,
  CouponResponse
} from './couponTypes';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { posRequest } from '@services/api/pos/posClient';
import { id, number, record, status, text, type PosRecord } from '@services/api/pos/posPayload';
import { marketingRecord, marketingRows } from '../marketingPayload';

function couponRecord(value: PosRecord): CouponRecord {
  return {
    id: id(value.id),
    bannerName: text(value.banner_url ?? value.banner) || null,
    title: text(value.title),
    code: text(value.code),
    discountType: value.discount_type === 'percent' ? 'percent' : 'amount',
    discount: number(value.discount),
    startDate: text(value.start_date),
    endDate: text(value.end_date),
    minimumPurchase: number(value.minimum_shopping),
    status: status(value.status)
  };
}

function couponBody(values: CouponInput): Record<string, unknown> {
  return {
    title: values.title,
    code: values.code,
    discount_type: values.discountType === 'percent' ? 'percent' : 'fixed',
    discount: values.discount,
    start_date: values.startDate || null,
    end_date: values.endDate || null,
    minimum_shopping: values.minimumPurchase,
    status: values.status,
    ...(values.bannerDataUrl ? { banner: values.bannerDataUrl } : {})
  };
}

function couponProductAssignment(value: PosRecord): CouponProductAssignment {
  return {
    id: id(value.id),
    couponId: id(value.coupon_id),
    productId: id(value.product_id),
    productName: text(value.coupon_product_name)
  };
}

export async function getCoupons(options?: PosPageOptions): Promise<CouponResponse> {
  const page = await posPage('api/v100/admin/coupons', options);
  return { success: true, items: page.items.map(couponRecord), total: page.total };
}

export async function createCoupon(values: CouponInput): Promise<void> {
  await posRequest('api/v100/admin/coupons', {
    method: 'POST',
    body: JSON.stringify(couponBody(values))
  });
}

export async function getCoupon(couponId: number): Promise<CouponRecord> {
  return couponRecord(
    marketingRecord(await posRequest<unknown>(`api/v100/admin/coupons/${couponId}`))
  );
}

export async function updateCoupon(couponId: number, values: CouponInput): Promise<void> {
  await posRequest(`api/v100/admin/coupons/${couponId}`, {
    method: 'PUT',
    body: JSON.stringify(couponBody(values))
  });
}

export async function deleteCoupon(couponId: number): Promise<void> {
  await posRequest(`api/v100/admin/coupons/${couponId}`, { method: 'DELETE' });
}

export async function getCouponProducts(
  couponId: number,
  options: PosPageOptions = {}
): Promise<CouponProductDetails> {
  const payload = marketingRecord(
    await posRequest<unknown>(`api/v100/admin/coupon-products/${couponId}`, {
      query: { ...options.query, page: options.page ?? 1, per_page: options.perPage ?? 20 },
      signal: options.signal
    })
  );
  return {
    couponId: id(payload.coupon_id) || couponId,
    lastPage: number(record(payload.pagination).last_page, 1),
    assignments: marketingRows(payload.coupon_products).map(couponProductAssignment),
    products: marketingRows(payload.products).map((product) => ({
      id: id(product.id),
      name: text(product.name)
    }))
  };
}

export async function syncCouponProducts(
  couponId: number,
  selectedProductIds: readonly number[]
): Promise<CouponProductDetails> {
  const desiredIds = new Set(
    selectedProductIds.filter((productId) => Number.isInteger(productId) && productId > 0)
  );

  const current = await getCouponProducts(couponId, { query: { assignments_only: true } });
  const currentIds = new Set(current.assignments.map((item) => item.productId));
  for (const productId of desiredIds) {
    if (currentIds.has(productId)) continue;
    await posRequest('api/v100/admin/coupon-products', {
      method: 'POST',
      body: JSON.stringify({ coupon_id: couponId, product_id: productId })
    });
  }
  for (const assignment of current.assignments) {
    if (assignment.productId <= 0) continue;
    if (desiredIds.has(assignment.productId)) continue;
    await posRequest(`api/v100/admin/coupon-products/${assignment.id}`, { method: 'DELETE' });
  }
  return getCouponProducts(couponId, { query: { assignments_only: true } });
}
