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

export function getSuppliers(): Promise<SuppliersResponse> {
  return getSupplierRecords();
}

export function createSupplier(values: SupplierInput): Promise<SupplierResponse> {
  return createSupplierRecord(values);
}

export function updateSupplier({ id, values }: UpdateSupplierRequest): Promise<SupplierResponse> {
  return updateSupplierRecord(id, values);
}

export function importSuppliers(values: SupplierInput[]): Promise<SuppliersResponse> {
  return importSupplierRecords(values);
}

export function deleteSupplier(id: number): Promise<SupplierDeleteResponse> {
  return deleteSupplierRecord(id);
}
