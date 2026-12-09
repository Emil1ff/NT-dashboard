export type CouponStatus = 'active' | 'inactive';

export interface CouponRecord {
  id: number;
  bannerName: string | null;
  title: string;
  code: string;
  discountType: 'percent' | 'amount';
  discount: number;
  startDate: string;
  endDate: string;
  minimumPurchase: number;
  status: CouponStatus;
}

export type CouponInput = Omit<CouponRecord, 'id'> & { bannerDataUrl?: string };

export interface CouponResponse {
  success: boolean;
  items: CouponRecord[];
  total: number;
}

export interface CouponProductAssignment {
  id: number;
  couponId: number;
  productId: number;
  productName: string;
}

export interface CouponProductOption {
  id: number;
  name: string;
}

export interface CouponProductDetails {
  lastPage: number;
  couponId: number;
  assignments: CouponProductAssignment[];
  products: CouponProductOption[];
}
