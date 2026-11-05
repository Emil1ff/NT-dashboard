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
}

export interface CatalogAttribute {
  id: number;
  name: string;
  status: 'active' | 'inactive';
  elements: CatalogAttributeElement[];
}

export interface CatalogAttributeInput {
  name: string;
  status: 'active' | 'inactive';
  elements: CatalogAttributeElement[];
}

export interface CatalogResponse<T> {
  success: true;
  items: T[];
}
