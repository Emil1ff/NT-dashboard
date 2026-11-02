'use server';

import {
  createCustomerRecord,
  deleteCustomerRecord,
  getCustomerRecords,
  setCustomerVerifiedRecord,
  updateCustomerRecord
} from './customerMock';
import type {
  CreateCustomerPayload,
  CustomerDeleteResponse,
  CustomerResponse,
  CustomersResponse,
  CustomerVerificationRequest,
  UpdateCustomerRequest
} from './customerTypes';

export async function getCustomers(): Promise<CustomersResponse> {
  return getCustomerRecords();
}

export async function createCustomer(values: CreateCustomerPayload): Promise<CustomerResponse> {
  return createCustomerRecord(values);
}

export async function updateCustomer({
  id,
  values
}: UpdateCustomerRequest): Promise<CustomerResponse> {
  return updateCustomerRecord(id, values);
}

export async function deleteCustomer(id: number): Promise<CustomerDeleteResponse> {
  return deleteCustomerRecord(id);
}

export async function setCustomerVerified({
  id,
  verified
}: CustomerVerificationRequest): Promise<CustomerResponse> {
  return setCustomerVerifiedRecord(id, verified);
}
