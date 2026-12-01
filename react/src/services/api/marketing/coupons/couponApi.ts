import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  CouponInput,
  CouponProductAssignment,
  CouponProductDetails,
  CouponRecord,
  CouponResponse
} from './couponTypes';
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

const storageKey = 'nt-dashboard-marketing-coupons';
const couponProductsStorageKey = 'nt-dashboard-marketing-coupon-products';
let memoryRecords: CouponRecord[] = [];
let memoryCouponProducts: CouponProductAssignment[] = [];

function response(items: CouponRecord[]): CouponResponse {
  return { success: true, items: [...items], total: items.length };
}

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

export async function getCoupons(): Promise<CouponResponse> {
  if (isPosConfigured()) {
    const payload = await posRequest<unknown>('api/v100/admin/coupons');
    const items = rows(payload).map(couponRecord);
    return { success: true, items, total: total(payload, items.length) };
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function createCoupon(values: CouponInput): Promise<CouponResponse> {
  if (isPosConfigured()) {
    await posRequest('api/v100/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(couponBody(values))
    });
    return getCoupons();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const id = memoryRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  memoryRecords = [{ id, ...values }, ...memoryRecords];
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function getCoupon(couponId: number): Promise<CouponRecord> {
  if (isPosConfigured()) {
    return couponRecord(record(await posRequest<unknown>(`api/v100/admin/coupons/${couponId}`)));
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords);
  const coupon = memoryRecords.find((item) => item.id === couponId);
  if (!coupon) throw new Error('Coupon not found');
  return { ...coupon };
}

export async function updateCoupon(couponId: number, values: CouponInput): Promise<CouponResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/coupons/${couponId}`, {
      method: 'PUT',
      body: JSON.stringify(couponBody(values))
    });
    return getCoupons();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords).map((item) =>
    item.id === couponId ? { ...item, ...values, bannerName: values.bannerName } : item
  );
  saveLocalRecords(storageKey, memoryRecords);
  return response(memoryRecords);
}

export async function deleteCoupon(couponId: number): Promise<CouponResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/coupons/${couponId}`, { method: 'DELETE' });
    return getCoupons();
  }
  memoryRecords = readLocalRecords(storageKey, memoryRecords).filter(
    (item) => item.id !== couponId
  );
  memoryCouponProducts = readLocalRecords(couponProductsStorageKey, memoryCouponProducts).filter(
    (item) => item.couponId !== couponId
  );
  saveLocalRecords(storageKey, memoryRecords);
  saveLocalRecords(couponProductsStorageKey, memoryCouponProducts);
  return response(memoryRecords);
}

export async function getCouponProducts(couponId: number): Promise<CouponProductDetails> {
  if (isPosConfigured()) {
    const payload = record(await posRequest<unknown>(`api/v100/admin/coupon-products/${couponId}`));
    return {
      couponId: id(payload.coupon_id) || couponId,
      assignments: rows(payload.coupon_products).map(couponProductAssignment),
      products: rows(payload.products).map((product) => ({
        id: id(product.id),
        name: text(product.name)
      }))
    };
  }

  memoryCouponProducts = readLocalRecords(couponProductsStorageKey, memoryCouponProducts);
  const { getProducts } = await import('@services/api/product/productApi');
  const productResponse = await getProducts({ page: 1, limit: 10_000 });
  return {
    couponId,
    assignments: memoryCouponProducts.filter((item) => item.couponId === couponId),
    products: productResponse.products.map((product) => ({ id: product.id, name: product.name }))
  };
}

export async function syncCouponProducts(
  couponId: number,
  selectedProductIds: readonly number[]
): Promise<CouponProductDetails> {
  const desiredIds = new Set(
    selectedProductIds.filter((productId) => Number.isInteger(productId) && productId > 0)
  );

  if (isPosConfigured()) {
    const current = await getCouponProducts(couponId);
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
    return getCouponProducts(couponId);
  }

  memoryCouponProducts = readLocalRecords(couponProductsStorageKey, memoryCouponProducts);
  const otherCoupons = memoryCouponProducts.filter((item) => item.couponId !== couponId);
  const currentByProduct = new Map(
    memoryCouponProducts
      .filter((item) => item.couponId === couponId)
      .map((item) => [item.productId, item])
  );
  let nextId = memoryCouponProducts.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  const selected = [...desiredIds].map((productId) => {
    const existing = currentByProduct.get(productId);
    if (existing) return existing;
    return { id: nextId++, couponId, productId, productName: '' };
  });
  memoryCouponProducts = [...otherCoupons, ...selected];
  saveLocalRecords(couponProductsStorageKey, memoryCouponProducts);
  return getCouponProducts(couponId);
}
