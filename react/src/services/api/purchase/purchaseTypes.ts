export type PurchasePageKind = 'list' | 'orders' | 'receipts' | 'returns';

export type PurchaseStatus = 'pending' | 'approved' | 'completed' | 'cancelled';
export type PurchaseAction =
  | 'view'
  | 'edit'
  | 'receive'
  | 'return'
  | 'confirm'
  | 'cancel'
  | 'cancel-missing';
export type PurchaseDocumentAction = Exclude<PurchaseAction, 'view' | 'edit'>;

export interface PurchaseRecord {
  id: number;
  purchaseNumber: string;
  supplierName: string;
  warehouse: string;
  date: string;
  total: number;
  receivedQuantity?: number;
  accepted?: boolean;
  conflictProducts?: number;
  orderedQuantity?: number;
  purchaseStatus?: PurchaseStatus;
  type?: 'full' | 'partial';
  totalProducts?: number;
  actions?: PurchaseAction[];
}

export interface PurchaseProductLine {
  productId: number;
  selectionKey: string;
  variantId?: number;
  infoId?: number;
  sku: string;
  name: string;
  orderQuantity: number;
  packageCount?: number;
  purchasePrice: number;
  salePrice?: number;
  note: string;
  batchRequired: boolean;
  batch: string;
  expiry: string;
}

export interface PurchaseSelectOption {
  value: string;
  label: string;
}

export interface PurchaseSupplierOption extends PurchaseSelectOption {
  company: string;
}

export interface PurchaseProductOption {
  id: number;
  selectionKey: string;
  variantId?: number;
  infoId?: number;
  sku: string;
  name: string;
  packageCount?: number;
  purchasePrice: number;
  salePrice?: number;
  batchRequired: boolean;
}

export interface PurchaseCreateOptions {
  direct: boolean;
  payment_mode: boolean;
  paid_amount: boolean;
  date: string;
}

export interface PurchaseOptions {
  workflow: PurchaseCreateOptions;
  suppliers: PurchaseSupplierOption[];
  warehouses: PurchaseSelectOption[];
  countries: PurchaseSelectOption[];
  regions: PurchaseSelectOption[];
  cities: PurchaseSelectOption[];
}

export interface PurchaseInput {
  supplierId: string;
  supplierName: string;
  warehouse: string;
  date: string;
  company: string;
  addressLine1: string;
  addressLine2: string;
  country: string;
  region: string;
  city: string;
  postalCode: string;
  shortAddress: string;
  note: string;
  purchaseType?: 'full' | 'partial';
  purchaseFlow: 'direct' | 'order';
  paidAmount?: number;
  paymentMethod?: 'cash' | 'bank' | 'online';
  products: PurchaseProductLine[];
}

export interface PurchaseResponse {
  success: boolean;
  items: PurchaseRecord[];
  total: number;
  lastPage: number;
}

export interface PurchaseLot {
  id: number;
  available: number;
  damaged: number;
}

export interface PurchaseMovementLine {
  id: number;
  product_id?: number;
  product?: string;
  stock_id?: number;
  remaining?: number;
  price: number;
  batch_required?: boolean;
  lots?: PurchaseLot[];
}

export interface PurchaseMovementOptions {
  date: string;
  purchase_date: string;
  legacy?: boolean;
  methods: ('cash' | 'bank' | 'online')[];
  editable?: string[];
  rows: PurchaseMovementLine[];
}

export interface PurchaseReceiveSubmission {
  id: number;
  purchase_id: number;
  created_at: string;
}

export interface PurchaseReceiveReview {
  id: number;
  status: string;
  can_approve?: boolean;
  preview: {
    fingerprint: string;
    rows: {
      purchase_item_id: number;
      product?: string;
      quantity?: number;
      old_purchase_price?: number;
      new_purchase_price?: number;
      stock_before?: number;
      stock_after?: number;
    }[];
  };
}
