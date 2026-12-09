export type CatalogUnitKind = 'weight' | 'measurement';

export interface CatalogUnit {
  id: number;
  name: string;
}

export interface CatalogUnitInput {
  name: string;
}

export interface CatalogAttributeElement {
  id: string;
  name: string;
  color: string;
  imageName: string | null;
  imageUrl?: string;
}

export interface CatalogAttribute {
  id: number;
  name: string;
  status?: 'active' | 'inactive';
  elements: CatalogAttributeElement[];
}

export interface CatalogAttributeProduct {
  id: number;
  name?: string;
  code?: string;
  category?: string;
  stockQuantity?: number;
}

export type CatalogAttributeInput = Partial<Omit<CatalogAttribute, 'id'>>;

export interface CatalogResponse<T> {
  success: true;
  total: number;
  items: T[];
}
