import type {
  MarketingCardAbilities,
  MarketingCustomerOption
} from '../customer-cards/customerCardTypes';

export type GiftCardStatus = 'active' | 'inactive' | 'blank';

export interface GiftCardRecord {
  id: number;
  barcode: string;
  initialAmount: number;
  currentDebt: number;
  name?: string;
  phone?: string;
  email?: string;
  status: GiftCardStatus;
  note: string;
  abilities: MarketingCardAbilities;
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

export interface GiftCardIssueInput {
  customerId?: number;
  issueAmount: number;
  paymentType: 'cash' | 'bank' | 'online';
  paymentDate?: string;
  bankAccountNumber?: string;
  bankTransactionNumber?: string;
  bankDate?: string;
  note: string;
}

export type GiftCardCustomerOption = MarketingCustomerOption;
