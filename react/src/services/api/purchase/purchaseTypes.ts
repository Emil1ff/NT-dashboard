export type PurchasePageKind = 'list' | 'orders' | 'receipts' | 'returns';

export type PurchaseStatus = 'pending' | 'approved' | 'completed' | 'cancelled';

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
}

export interface PurchaseProductLine {
  productId: number;
  sku: string;
  name: string;
  orderQuantity: number;
  packageCount: number;
  purchasePrice: number;
  salePrice: number;
  note: string;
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
  sku: string;
  name: string;
  packageCount: number;
  purchasePrice: number;
  salePrice: number;
}

export interface PurchaseOptions {
  suppliers: PurchaseSupplierOption[];
  warehouses: PurchaseSelectOption[];
  products: PurchaseProductOption[];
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
  purchaseType: 'full' | 'partial';
  products: PurchaseProductLine[];
}

export interface PurchaseResponse {
  success: boolean;
  items: PurchaseRecord[];
  total: number;
}
