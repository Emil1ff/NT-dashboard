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
import { id, status, text, type PosRecord } from '@services/api/pos/posPayload';

function posSupplier(item: PosRecord): import('./supplierTypes').Supplier {
  return {
    id: id(item.id), firstName: text(item.first_name), lastName: text(item.last_name),
    email: text(item.email), phone: text(item.phone), company: text(item.company),
    position: text(item.designation), addressLine1: text(item.address_line_1),
    addressLine2: text(item.address_line_2), country: text(item.country),
    region: text(item.state), city: text(item.city), postalCode: text(item.zipcode),
    shortAddress: text(item.short_address), avatarName: text(item.avatar) || null,
    status: status(item.status), createdAt: text(item.created_at)
  };
}

function supplierBody(values: SupplierInput) {
  return {
    first_name: values.firstName, last_name: values.lastName, email: values.email || null,
    phone: values.phone || null, company: values.company || null, designation: values.position || null,
    address_line_1: values.addressLine1 || null, address_line_2: values.addressLine2 || null,
    ...(Number.isFinite(Number(values.country)) && values.country ? { country: Number(values.country) } : {}),
    ...(Number.isFinite(Number(values.region)) && values.region ? { state: Number(values.region) } : {}),
    ...(Number.isFinite(Number(values.city)) && values.city ? { city: Number(values.city) } : {}),
    zipcode: values.postalCode || null, short_address: values.shortAddress || null,
    status: values.status
  };
}

export function getSuppliers(): Promise<SuppliersResponse> {
  if (isPosConfigured()) return posCollection('api/v100/admin/suppliers').then((items) => ({
    success: true, message: 'Suppliers loaded', suppliers: items.map(posSupplier), total: items.length
  }));
  return getSupplierRecords();
}

export function createSupplier(values: SupplierInput): Promise<SupplierResponse> {
  if (isPosConfigured()) return posRequest<PosRecord>('api/v100/admin/suppliers', {
    method: 'POST', body: JSON.stringify(supplierBody(values))
  }).then((item) => ({ success: true, message: 'Supplier created', supplier: posSupplier(item) }));
  return createSupplierRecord(values);
}

export function updateSupplier({ id, values }: UpdateSupplierRequest): Promise<SupplierResponse> {
  if (isPosConfigured()) return posRequest<PosRecord>(`api/v100/admin/suppliers/${id}`, {
    method: 'PUT', body: JSON.stringify(supplierBody(values))
  }).then((item) => ({ success: true, message: 'Supplier updated', supplier: posSupplier(item) }));
  return updateSupplierRecord(id, values);
}

export function importSuppliers(values: SupplierInput[]): Promise<SuppliersResponse> {
  if (isPosConfigured()) return (async () => {
    for (const supplier of values) await createSupplier(supplier);
    return getSuppliers();
  })();
  return importSupplierRecords(values);
}

export function deleteSupplier(id: number): Promise<SupplierDeleteResponse> {
  if (isPosConfigured()) return posRequest(`api/v100/admin/suppliers/${id}`, { method: 'DELETE' })
    .then(() => ({ success: true, message: 'Supplier deleted', id }));
  return deleteSupplierRecord(id);
}
