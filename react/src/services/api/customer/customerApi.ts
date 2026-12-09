import type {
  CreateCustomerPayload,
  CustomerDeleteResponse,
  CustomerResponse,
  CustomersResponse,
  CustomerVerificationRequest,
  UpdateCustomerRequest
} from './customerTypes';
import type { LookupPageLoader } from '@shared/lib/lookupPage';
import { posRequest } from '@services/api/pos/posClient';
import { posPage, type PosPageOptions } from '@services/api/pos/posCollection';
import { locationId, locationIdentifier, locationValue } from '@services/api/pos/posLocations';
import { id, requiredId, status, text, type PosRecord } from '@services/api/pos/posPayload';

async function posCustomer(
  item: PosRecord,
  resolveLocations = true
): Promise<import('./customerTypes').Customer> {
  const location = (value: unknown, kind: Parameters<typeof locationValue>[1]) =>
    resolveLocations ? locationValue(value, kind) : locationIdentifier(value);
  const [country, region, city, billingCountry, billingRegion, billingCity] = await Promise.all([
    location(item.country, 'countries'),
    location(item.state, 'states'),
    location(item.city, 'cities'),
    location(item.b_country, 'countries'),
    location(item.b_state, 'states'),
    location(item.b_city, 'cities')
  ]);
  const address = {
    line1: text(item.address_line_1),
    line2: text(item.address_line_2),
    country,
    countryId: locationIdentifier(item.country),
    region,
    regionId: locationIdentifier(item.state),
    city,
    cityId: locationIdentifier(item.city),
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
          countryId: locationIdentifier(item.b_country),
          region: billingRegion,
          regionId: locationIdentifier(item.b_state),
          city: billingCity,
          cityId: locationIdentifier(item.b_city),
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

export async function getCustomers(options?: PosPageOptions): Promise<CustomersResponse> {
  const { items, total } = await posPage('api/v100/admin/customers', options);
  return {
    success: true,
    message: 'Customers loaded',
    customers: await Promise.all(items.map((item) => posCustomer(item, false))),
    total
  };
}

export const loadCustomerLookupPage: LookupPageLoader = async ({ search, page, signal }) => {
  const result = await posPage('api/v100/admin/dropdown-customers', {
    page,
    perPage: 20,
    query: { search: search || undefined },
    signal
  });
  const options = result.items.flatMap((item) => {
    const customerId = id(item.id);
    const name = text(item.full_name ?? item.name).trim();
    return customerId > 0 && name ? [{ value: String(customerId), label: name }] : [];
  });
  return { options, lastPage: result.lastPage };
};

export async function getCustomer(id: number): Promise<CustomerResponse> {
  const item = await posRequest<PosRecord>(`api/v100/admin/customers/${id}`);
  return { success: true, message: 'Customer loaded', customer: await posCustomer(item) };
}

export async function createCustomer(values: CreateCustomerPayload): Promise<CustomerResponse> {
  const item = await posRequest<PosRecord>('api/v100/admin/customers', {
    method: 'POST',
    body: JSON.stringify(await customerBody(values))
  });
  return { success: true, message: 'Customer created', customer: await posCustomer(item) };
}

export async function updateCustomer({
  id,
  values
}: UpdateCustomerRequest): Promise<CustomerResponse> {
  const item = await posRequest<PosRecord>(`api/v100/admin/customers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(await customerBody(values))
  });
  return { success: true, message: 'Customer updated', customer: await posCustomer(item) };
}

export async function deleteCustomer(id: number): Promise<CustomerDeleteResponse> {
  await posRequest(`api/v100/admin/customers/${id}`, { method: 'DELETE' });
  return { success: true, message: 'Customer deleted', id };
}

export async function setCustomerVerified({
  id,
  verified
}: CustomerVerificationRequest): Promise<CustomerResponse> {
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
