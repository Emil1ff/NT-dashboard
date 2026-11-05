import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';
import type {
  Supplier,
  SupplierDeleteResponse,
  SupplierInput,
  SupplierResponse,
  SuppliersResponse
} from './supplierTypes';

const STORAGE_KEY = 'nt_dashboard_suppliers';

const initialSuppliers: Supplier[] = [
  {
    id: 1,
    firstName: 'Apple',
    lastName: 'Təchizat',
    email: 'supplier01@demo-tech.az',
    phone: '+994124000001',
    company: 'Apple Distribution',
    position: 'Satış təmsilçisi',
    addressLine1: 'Nizami küçəsi 10',
    addressLine2: '',
    country: 'az',
    region: 'Bakı',
    city: 'Bakı',
    postalCode: 'AZ1000',
    shortAddress: 'Bakı, Nizami küçəsi 10',
    avatarName: null,
    status: 'active',
    createdAt: new Date(Date.UTC(2026, 0, 1)).toISOString()
  }
];

const supplierRecords = readLocalRecords(STORAGE_KEY, initialSuppliers);

export async function getSupplierRecords(): Promise<SuppliersResponse> {
  return {
    success: true,
    message: 'Suppliers loaded',
    suppliers: supplierRecords.map((supplier) => ({ ...supplier })),
    total: supplierRecords.length
  };
}

export async function createSupplierRecord(values: SupplierInput): Promise<SupplierResponse> {
  const supplier: Supplier = {
    ...values,
    id: supplierRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1,
    createdAt: new Date().toISOString()
  };
  supplierRecords.unshift(supplier);
  saveLocalRecords(STORAGE_KEY, supplierRecords);
  return { success: true, message: 'Supplier created', supplier: { ...supplier } };
}

export async function updateSupplierRecord(
  id: number,
  values: SupplierInput
): Promise<SupplierResponse> {
  const index = supplierRecords.findIndex((supplier) => supplier.id === id);
  if (index === -1) return { success: false, message: 'Supplier not found' };

  const supplier: Supplier = {
    ...supplierRecords[index],
    ...values,
    id
  };
  supplierRecords[index] = supplier;
  saveLocalRecords(STORAGE_KEY, supplierRecords);
  return { success: true, message: 'Supplier updated', supplier: { ...supplier } };
}

export async function importSupplierRecords(values: SupplierInput[]): Promise<SuppliersResponse> {
  let nextId = supplierRecords.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  const imported = values.map<Supplier>((supplier) => ({
    ...supplier,
    id: nextId++,
    createdAt: new Date().toISOString()
  }));
  supplierRecords.unshift(...imported);
  saveLocalRecords(STORAGE_KEY, supplierRecords);
  return getSupplierRecords();
}

export async function deleteSupplierRecord(id: number): Promise<SupplierDeleteResponse> {
  const index = supplierRecords.findIndex((supplier) => supplier.id === id);
  if (index === -1) return { success: false, message: 'Supplier not found', id };

  supplierRecords.splice(index, 1);
  saveLocalRecords(STORAGE_KEY, supplierRecords);
  return { success: true, message: 'Supplier deleted', id };
}
