export type GiftCardStatus = 'active' | 'inactive';

export interface GiftCardRecord {
  id: number;
  barcode: string;
  initialAmount: number;
  currentDebt: number;
  status: GiftCardStatus;
  note: string;
}

export interface GiftCardInput {
  barcode: string;
  note: string;
}

export interface GiftCardResponse {
  success: boolean;
  items: GiftCardRecord[];
  total: number;
}
