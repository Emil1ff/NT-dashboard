export interface Product {
  id: number;
  photo_url: string;
  name: string;
  description: string;
  created_at: string;
  price: number;
  category: string;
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
}

export interface UpdateProductPayload {
  id: number;
  values: ProductMutationPayload;
}
