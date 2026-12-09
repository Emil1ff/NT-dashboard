export type ProductCatalogKind = 'categories' | 'brands' | 'manufacturers';
export type ProductCatalogStatus = 'active' | 'inactive';

export interface ProductCatalogEntity {
  id: number;
  name: string;
  parent: string;
  description: string;
  imageName: string | null;
  status: ProductCatalogStatus;
}

export type ProductCatalogInput = Omit<ProductCatalogEntity, 'id'>;

export interface ProductCatalogResponse {
  success: boolean;
  message: string;
  total: number;
  items: ProductCatalogEntity[];
}
