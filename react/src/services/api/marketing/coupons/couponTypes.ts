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

export type CouponInput = Omit<CouponRecord, 'id'>;

export interface CouponResponse {
  success: boolean;
  items: CouponRecord[];
  total: number;
}
