export type MarketingStatus = 'active' | 'inactive';
export type MarketingCardKind = 'customer' | 'gift';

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
  status: MarketingStatus;
}

export type CouponInput = Omit<CouponRecord, 'id'>;

export interface MarketingCardRecord {
  id: number;
  kind: MarketingCardKind;
  name: string;
  barcode: string;
  initialAmount: number;
  currentDebt: number;
  bonusMethod: string;
  status: MarketingStatus;
  note: string;
}

export interface MarketingCardInput {
  barcode: string;
  note: string;
}

export interface MarketingResponse<T> {
  success: boolean;
  items: T[];
  total: number;
}
