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
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { locationId, locationValue } from '@services/api/pos/posLocations';
import { requiredId, status, text, type PosRecord } from '@services/api/pos/posPayload';

async function posCustomer(item: PosRecord): Promise<import('./customerTypes').Customer> {
  const [country, region, city, billingCountry, billingRegion, billingCity] = await Promise.all([
    locationValue(item.country, 'countries'),
    locationValue(item.state, 'states'),
    locationValue(item.city, 'cities'),
    locationValue(item.b_country, 'countries'),
    locationValue(item.b_state, 'states'),
    locationValue(item.b_city, 'cities')
  ]);
  const address = {
    line1: text(item.address_line_1),
    line2: text(item.address_line_2),
    country,
    region,
    city,
    postalCode: text(item.zipcode),
    shortAddress: text(item.short_address)
  };
  const billingSame =
    item.billing_same === true || item.billing_same === 1 || item.billing_same === '1';
  return {
    id: requiredId(item.id, 'Customer'),
    firstName: text(item.first_name),
    lastName: text(item.last_name),
    email: text(item.email),
    phone: text(item.phone),
    company: text(item.company),
    position: text(item.designation),
    source: text(item.source),
    address,
    billingAddress: billingSame
      ? { ...address }
      : {
          line1: text(item.b_address_line_1),
          line2: text(item.b_address_line_2),
          country: billingCountry,
          region: billingRegion,
          city: billingCity,
          postalCode: text(item.b_zipcode),
          shortAddress: text(item.b_short_address)
        },
    status: status(item.status),
    verified: item.is_verified === 'verified',
    avatarName: text(item.avatar) || null,
    createdAt: text(item.created_at)
  };
}

async function customerBody(
  values: CreateCustomerPayload | import('./customerTypes').UpdateCustomerPayload
) {
  const body: Record<string, unknown> = {
    first_name: values.firstName,
    last_name: values.lastName,
    email: values.email,
    phone: values.phone,
    company: values.company || null,
    designation: values.position || null,
    address_line_1: values.address.line1 || null,
    address_line_2: values.address.line2 || null,
    country: await locationId(values.address.country, 'countries'),
    state: await locationId(values.address.region, 'states'),
    city: await locationId(values.address.city, 'cities'),
    zipcode: values.address.postalCode || null,
    short_address: values.address.shortAddress || null,
    billing_same: values.billingSameAsAddress,
    status: values.status
  };
  if (values.avatarDataUrl?.startsWith('data:image/')) body.avatar = values.avatarDataUrl;
  if (!values.billingSameAsAddress)
    Object.assign(body, {
      b_first_name: values.firstName,
      b_last_name: values.lastName,
      b_email: values.email,
      b_phone: values.phone,
      b_address_line_1: values.billingAddress.line1 || null,
      b_address_line_2: values.billingAddress.line2 || null,
      b_country: await locationId(values.billingAddress.country, 'countries'),
      b_state: await locationId(values.billingAddress.region, 'states'),
      b_city: await locationId(values.billingAddress.city, 'cities'),
      b_zipcode: values.billingAddress.postalCode || null,
      b_short_address: values.billingAddress.shortAddress || null
    });
  if (values.password)
    Object.assign(body, {
      password: values.password,
      password_confirmation: values.password
    });
  return body;
}

export async function getCustomers(): Promise<CustomersResponse> {
  if (isPosConfigured()) {
    const items = await posCollection('api/v100/admin/customers');
    return {
      success: true,
      message: 'Customers loaded',
      customers: await Promise.all(items.map(posCustomer)),
      total: items.length
    };
  }
  return getCustomerRecords();
}

export async function getCustomer(id: number): Promise<CustomerResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>(`api/v100/admin/customers/${id}`);
    return { success: true, message: 'Customer loaded', customer: await posCustomer(item) };
  }
  const response = await getCustomerRecords();
  return {
    success: true,
    message: 'Customer loaded',
    customer: response.customers.find((customer) => customer.id === id)
  };
}

export async function createCustomer(values: CreateCustomerPayload): Promise<CustomerResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>('api/v100/admin/customers', {
      method: 'POST',
      body: JSON.stringify(await customerBody(values))
    });
    return { success: true, message: 'Customer created', customer: await posCustomer(item) };
  }
  return createCustomerRecord(values);
}

export async function updateCustomer({
  id,
  values
}: UpdateCustomerRequest): Promise<CustomerResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>(`api/v100/admin/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(await customerBody(values))
    });
    return { success: true, message: 'Customer updated', customer: await posCustomer(item) };
  }
  return updateCustomerRecord(id, values);
}

export async function deleteCustomer(id: number): Promise<CustomerDeleteResponse> {
  if (isPosConfigured()) {
    await posRequest(`api/v100/admin/customers/${id}`, { method: 'DELETE' });
    return { success: true, message: 'Customer deleted', id };
  }
  return deleteCustomerRecord(id);
}

export async function setCustomerVerified({
  id,
  verified
}: CustomerVerificationRequest): Promise<CustomerResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>(`api/v100/admin/customers/verify/${id}`, {
      method: 'POST',
      body: JSON.stringify({ is_verified: verified ? 'verified' : 'unverified' })
    });
    return {
      success: true,
      message: 'Customer verification updated',
      customer: await posCustomer(item)
    };
  }
  return setCustomerVerifiedRecord(id, verified);
}
