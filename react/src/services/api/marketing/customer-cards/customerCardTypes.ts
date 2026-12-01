export type CustomerCardStatus = 'active' | 'inactive';

export interface MarketingCardAbilities {
  assign: boolean;
  issue: boolean;
  delete: boolean;
}

export interface MarketingCustomerOption {
  id: number;
  name: string;
}

export interface MarketingCardBonusTier {
  min: number | null;
  max: number | null;
  percent: number;
}

export interface CustomerCardRecord {
  id: number;
  name: string;
  barcode: string;
  currentDebt: number;
  bonusMethod: string;
  bonusPercent?: number;
  phone?: string;
  email?: string;
  status: CustomerCardStatus;
  note: string;
  abilities: MarketingCardAbilities;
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

export interface CustomerCardAssignInput {
  customerId: number;
  bonusMethod: 1 | 2;
  bonusPercent: number;
  bonusPercentTierBase?: number;
  tiers: MarketingCardBonusTier[];
  note: string;
}
