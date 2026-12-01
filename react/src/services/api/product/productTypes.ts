export type ProductStatus = 'active' | 'inactive';
export type ProductAvailability = 'customer' | 'warehouse' | 'both';

export interface Product {
  id: number;
  photo_url: string;
  imageName: string | null;
  name: string;
  muk: string;
  sku: string;
  barcode: string;
  category: string;
  brand: string;
  manufacturer: string;
  model: string;
  salesType: string;
  stockQuantity: number;
  packageCount: number;
  measure: string;
  salePrice: number;
  purchasePrice: number;
  price: number;
  alertQuantity: number;
  vatIncluded: boolean;
  taxRate: number;
  notes: string;
  description: string;
  status: ProductStatus;
  availability: ProductAvailability;
  installment: boolean;
  variant: boolean;
  partial: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  categories?: string;
  search?: string;
  sort?: string;
}

export interface ProductsResponse {
  success: boolean;
  time: string;
  message: string;
  total_products: number;
  offset: number;
  limit: number;
  products: Product[];
}

export interface ProductResponse {
  success: boolean;
  message: string;
  time?: string;
  product?: Product;
}

export interface ProductMutationPayload {
  name: string;
  category: string;
  price: number;
  description: string;
  imageName?: string | null;
  muk?: string;
  sku?: string;
  barcode?: string;
  brand?: string;
  manufacturer?: string;
  model?: string;
  salesType?: string;
  stockQuantity?: number;
  warehouseId?: number;
  packageCount?: number;
  measure?: string;
  salePrice?: number;
  purchasePrice?: number;
  alertQuantity?: number;
  vatIncluded?: boolean;
  taxRate?: number;
  notes?: string;
  status?: ProductStatus;
  availability?: ProductAvailability;
  installment?: boolean;
  variant?: boolean;
  partial?: boolean;
}

export interface UpdateProductPayload {
  id: number;
  values: ProductMutationPayload;
}
