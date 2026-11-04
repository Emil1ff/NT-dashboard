'use server';

import { fakeProducts } from './productMock';
import type {
  ProductFilters,
  ProductMutationPayload,
  ProductResponse,
  ProductsResponse,
  UpdateProductPayload
} from './productTypes';

/** Product transport layer. Redux state and request lifecycles belong to productSlice. */
export async function getProducts(filters: ProductFilters): Promise<ProductsResponse> {
  return fakeProducts.getProducts(filters);
}

export async function getProduct(id: number): Promise<ProductResponse> {
  return fakeProducts.getProductById(id);
}

export async function createProduct(values: ProductMutationPayload): Promise<ProductResponse> {
  return fakeProducts.createProduct(values);
}

export async function updateProduct({
  id,
  values
}: UpdateProductPayload): Promise<ProductResponse> {
  return fakeProducts.updateProduct(id, values);
}

export async function deleteProduct(id: number): Promise<ProductResponse> {
  return fakeProducts.deleteProduct(id);
}
