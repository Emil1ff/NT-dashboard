import {
  createSupplierRecord,
  deleteSupplierRecord,
  getSupplierRecords,
  importSupplierRecords,
  updateSupplierRecord
} from './supplierMock';
import type {
  SupplierDeleteResponse,
  SupplierInput,
  SupplierResponse,
  SuppliersResponse,
  UpdateSupplierRequest
} from './supplierTypes';
import { isPosConfigured, posRequest } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { locationId, locationValue } from '@services/api/pos/posLocations';
import { requiredId, status, text, type PosRecord } from '@services/api/pos/posPayload';

async function posSupplier(item: PosRecord): Promise<import('./supplierTypes').Supplier> {
  const [country, region, city] = await Promise.all([
    locationValue(item.country, 'countries'),
    locationValue(item.state, 'states'),
    locationValue(item.city, 'cities')
  ]);
  return {
    id: requiredId(item.id, 'Supplier'),
    firstName: text(item.first_name),
    lastName: text(item.last_name),
    email: text(item.email),
    phone: text(item.phone),
    company: text(item.company),
    position: text(item.designation),
    addressLine1: text(item.address_line_1),
    addressLine2: text(item.address_line_2),
    country,
    region,
    city,
    postalCode: text(item.zipcode),
    shortAddress: text(item.short_address),
    avatarName: text(item.avatar) || null,
    status: status(item.status),
    createdAt: text(item.created_at)
  };
}

async function supplierBody(values: SupplierInput) {
  const [country, state, city] = await Promise.all([
    locationId(values.country, 'countries'),
    locationId(values.region, 'states'),
    locationId(values.city, 'cities')
  ]);
  return {
    first_name: values.firstName,
    last_name: values.lastName,
    email: values.email || null,
    phone: values.phone || null,
    company: values.company || null,
    designation: values.position || null,
    address_line_1: values.addressLine1 || null,
    address_line_2: values.addressLine2 || null,
    country,
    state,
    city,
    zipcode: values.postalCode || null,
    short_address: values.shortAddress || null,
    status: values.status
  };
}

function supplierAvatar(values: SupplierInput): Record<string, unknown> {
  return values.avatarDataUrl?.startsWith('data:image/') ? { avatar: values.avatarDataUrl } : {};
}

export async function getSuppliers(): Promise<SuppliersResponse> {
  if (isPosConfigured()) {
    const items = await posCollection('api/v100/admin/suppliers');
    return {
      success: true,
      message: 'Suppliers loaded',
      suppliers: await Promise.all(items.map(posSupplier)),
      total: items.length
    };
  }
  return getSupplierRecords();
}

export async function getSupplier(id: number): Promise<SupplierResponse> {
  if (isPosConfigured()) {
    const item = await posRequest<PosRecord>(`api/v100/admin/suppliers/${id}`);
    return { success: true, message: 'Supplier loaded', supplier: await posSupplier(item) };
  }
  const response = await getSupplierRecords();
  return {
    success: true,
    message: 'Supplier loaded',
    supplier: response.suppliers.find((supplier) => supplier.id === id)
  };
}

export async function createSupplier(values: SupplierInput): Promise<SupplierResponse> {
  if (isPosConfigured())
    return posRequest<PosRecord>('api/v100/admin/suppliers', {
      method: 'POST',
      body: JSON.stringify({ ...(await supplierBody(values)), ...supplierAvatar(values) })
    }).then(async (item) => ({
      success: true,
      message: 'Supplier created',
      supplier: await posSupplier(item)
    }));
  return createSupplierRecord(values);
}

export async function updateSupplier({
  id,
  values
}: UpdateSupplierRequest): Promise<SupplierResponse> {
  if (isPosConfigured())
    return posRequest<PosRecord>(`api/v100/admin/suppliers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...(await supplierBody(values)), ...supplierAvatar(values) })
    }).then(async (item) => ({
      success: true,
      message: 'Supplier updated',
      supplier: await posSupplier(item)
    }));
  return updateSupplierRecord(id, values);
}

export function importSuppliers(values: SupplierInput[]): Promise<SuppliersResponse> {
  if (isPosConfigured())
    return (async () => {
      for (const supplier of values) await createSupplier(supplier);
      return getSuppliers();
    })();
  return importSupplierRecords(values);
}

export function deleteSupplier(id: number): Promise<SupplierDeleteResponse> {
  if (isPosConfigured())
    return posRequest(`api/v100/admin/suppliers/${id}`, { method: 'DELETE' }).then(() => ({
      success: true,
      message: 'Supplier deleted',
      id
    }));
  return deleteSupplierRecord(id);
}
