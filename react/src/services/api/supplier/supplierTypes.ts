export type SupplierStatus = 'active' | 'inactive';

export interface Supplier {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  position: string;
  addressLine1: string;
  addressLine2: string;
  country: string;
  countryId?: string;
  region: string;
  regionId?: string;
  city: string;
  cityId?: string;
  postalCode: string;
  shortAddress: string;
  avatarName: string | null;
  status: SupplierStatus;
  createdAt: string;
}

export type SupplierInput = Omit<Supplier, 'id' | 'createdAt'> & {
  avatarDataUrl?: string;
};

export interface SuppliersResponse {
  success: boolean;
  message: string;
  suppliers: Supplier[];
  total: number;
}

export interface SupplierResponse {
  success: boolean;
  message: string;
  supplier?: Supplier;
}

export interface SupplierDeleteResponse {
  success: boolean;
  message: string;
  id: number;
}

export interface UpdateSupplierRequest {
  id: number;
  values: SupplierInput;
}
