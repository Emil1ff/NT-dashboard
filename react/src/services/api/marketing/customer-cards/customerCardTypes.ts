export type CustomerCardStatus = 'active' | 'inactive';

export interface CustomerCardRecord {
  id: number;
  name: string;
  barcode: string;
  currentDebt: number;
  bonusMethod: string;
  status: CustomerCardStatus;
  note: string;
}

export interface CustomerCardInput {
  barcode: string;
  note: string;
}

export interface CustomerCardResponse {
  success: boolean;
  items: CustomerCardRecord[];
  total: number;
}
