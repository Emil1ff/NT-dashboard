export type CustomerStatus = 'active' | 'inactive';

export interface CustomerAddress {
  line1: string;
  line2: string;
  country: string;
  countryId?: string;
  region: string;
  regionId?: string;
  city: string;
  cityId?: string;
  postalCode: string;
  shortAddress: string;
}

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  position: string;
  source: string;
  address: CustomerAddress;
  billingAddress: CustomerAddress;
  status: CustomerStatus;
  verified: boolean;
  avatarName: string | null;
  createdAt: string;
}

export interface CreateCustomerPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  company: string;
  position: string;
  source: string;
  address: CustomerAddress;
  billingSameAsAddress: boolean;
  billingAddress: CustomerAddress;
  status: CustomerStatus;
  avatarName: string | null;
  avatarDataUrl?: string;
}

export interface UpdateCustomerPayload extends Omit<CreateCustomerPayload, 'password'> {
  password?: string;
}

export interface UpdateCustomerRequest {
  id: number;
  values: UpdateCustomerPayload;
}

export interface CustomerVerificationRequest {
  id: number;
  verified: boolean;
}

export interface CustomersResponse {
  success: boolean;
  message: string;
  customers: Customer[];
  total: number;
}

export interface CustomerResponse {
  success: boolean;
  message: string;
  customer?: Customer;
}

export interface CustomerDeleteResponse {
  success: boolean;
  message: string;
  id: number;
}
