export type SalePaymentType = 'cash' | 'card' | 'bank';
export type SaleStatus = 'completed' | 'draft';
export type SaleDeliveryStatus = 'delivered' | 'pending';
export type InvoiceDeliveryStatus = SaleDeliveryStatus | 'processing' | 'canceled';
export type SaleMode = 'normal' | 'ordered';
export type SalePriceApprovalStatus = 'pending' | 'approved' | 'rejected' | 'consumed' | 'expired';

export interface SalePriceApproval {
  id: number;
  status: SalePriceApprovalStatus;
  decision_note?: string;
  expires_at: string;
}

export interface SalePriceReview extends SalePriceApproval {
  created_at: string;
  requested_by?: { id: number; name: string };
  decided_by?: { id: number; name: string };
  decided_at?: string;
  remaining_loss?: number;
  invoice_id?: number;
  consumed_at?: string;
  warehouse?: { id: number; name: string };
  reason?: string;
  fingerprint?: string;
  can_approve?: true;
  can_reject?: true;
  lines: {
    product_name: string;
    quantity: number;
    effective_unit_price: number;
    cost_price?: number;
    profit?: number;
  }[];
  totals?: { total_loss?: number; total_profit?: number };
}
export interface InvoicePaymentRow {
  id: number;
  date?: string;
  payment_type?: string;
  amount?: number | string;
  notes?: string;
}
export interface SaleOption {
  id: number;
  name: string;
}

export interface SaleRecord {
  id: number;
  canEdit?: boolean;
  invoiceNumber: string;
  warehouse: string;
  warehouseId: number;
  date: string;
  customerName: string;
  total: number;
  paid: number;
  debt: number;
  paymentType?: SalePaymentType;
  status: SaleStatus;
  deliveryStatus?: InvoiceDeliveryStatus;
}

export interface SaleExpense {
  title: string;
  category: number;
  amount: number;
  customer_amount: number | null;
  customer_charge: boolean;
  show_on_receipt: boolean;
  paid: boolean;
  payment_type: 'cash' | 'bank' | 'online';
  notes?: string;
}

export interface SaleExpenseOptions {
  allowed: boolean;
  canPay: boolean;
  canNote: boolean;
  canCreateCategory: boolean;
  categories: SaleOption[];
}

export type SaleMarketingCardType = 'gift_card' | 'customer_card';

export interface SaleMarketingCard {
  id: number;
  type: SaleMarketingCardType;
  name?: string;
  barcode?: string;
  balance?: number;
  useForPayment: boolean;
}

export interface SaleCardQuote {
  applied: number;
  cards: Array<Pick<SaleMarketingCard, 'id' | 'name' | 'barcode' | 'balance'> & { applied: number }>;
}

export interface SaleCouponLine {
  discount: number;
  discount_type: 'fixed' | 'percent';
}

export type SaleBankField = 'ac_no' | 't_no' | 'date';
export type SaleBankInfo = Partial<Record<SaleBankField, string>>;

export interface SalePaymentAllocation {
  type: SalePaymentType;
  received: number;
  amount: number;
}

export interface SaleInput {
  orderedDraft?: { id: string; version: number };
  mode: SaleMode;
  customerId?: number;
  representativeId?: number;
  walkIn?: { name: string; phone: string };
  storeId?: number;
  warehouseId?: number;
  items: SaleLineInput[];
  expenses?: SaleExpense[];
  discountPercent?: number;
  fixedDiscount?: number;
  notes?: string;
  date?: string;
  dueDate?: string;
  paid?: number;
  received?: number;
  bankInfo?: SaleBankInfo;
  paymentAllocations?: SalePaymentAllocation[];
  couponCode?: string;
  marketingCards?: SaleMarketingCard[];
  loyaltyCardId?: number;
  creditSale: boolean;
  paymentType: SalePaymentType | SaleMarketingCardType;
  deliveryStatus?: SaleDeliveryStatus;
  billing?: SaleAddress;
  shipping?: SaleAddress & { printOnReceipt?: boolean };
  reservation?: Pick<HeldSale, 'id' | 'version'>;
}

export interface SaleAddress {
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

export interface SaleLineInput {
  productStockId: number;
  productInfoId?: number;
  productId: number;
  productName: string;
  code: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  stock?: number | null;
  orderFromSupplier?: boolean;
  supplierId?: number;
  expectedDate?: string;
}

export interface SaleCreateResult {
  id: number;
  stockAvailability: Map<number, number>;
}

export interface SaleOptions {
  products: Array<{
    id: number;
    productId: number;
    infoId?: number;
    warehouseId: number;
    name: string;
    code: string;
    barcode: string;
    stock: number | null;
    inStock: boolean;
    price: number;
    imageUrl?: string;
    categoryId?: number;
  }>;
  customers: Array<{ id: number; name: string }>;
  categories: Array<{ id: number; name: string }>;
}

export interface HeldSaleDraft {
  customerId: number;
  representativeId?: number;
  walkIn?: SaleInput['walkIn'];
  warehouseId: number;
  items: Array<SaleLineInput & { stock: number | null }>;
  expenses?: SaleExpense[];
  date: string;
  dueDate: string;
  discountPercent: number;
  fixedDiscount?: number;
  paid: number;
  paymentType: SalePaymentType;
  bankInfo?: SaleBankInfo;
  paymentAllocations?: SalePaymentAllocation[];
  couponCode?: string;
  couponLines?: SaleCouponLine[];
  marketingCards?: SaleMarketingCard[];
  cardQuote?: SaleCardQuote;
  creditSale: boolean;
  delivery: boolean;
  notes: string;
  billing: SaleAddress;
  shipping: SaleAddress & { printOnReceipt?: boolean };
}

export interface HeldSale {
  id: string;
  version: number;
  createdAt: string;
  expiresAt: string | null;
  durationMinutes: number;
  customerName: string;
  itemCount: number;
  total: number;
  canRestore: boolean;
  draft?: HeldSaleDraft;
}

export interface SalesResponse {
  success: boolean;
  items: SaleRecord[];
  total: number;
  page: number;
  lastPage: number;
}
