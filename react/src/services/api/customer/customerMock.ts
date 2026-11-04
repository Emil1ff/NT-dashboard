import type {
  CreateCustomerPayload,
  Customer,
  CustomerDeleteResponse,
  CustomerResponse,
  CustomersResponse,
  UpdateCustomerPayload
} from './customerTypes';
import { readLocalRecords, saveLocalRecords } from '@services/api/localRecords';

const STORAGE_KEY = 'nt_dashboard_customers';

const firstNames = [
  'Aysel',
  'Edythe',
  'Elvin',
  'Günel',
  'Kamran',
  'Leyla',
  'Murad',
  'Nigar',
  'Orxan',
  'Rəna',
  'Samir',
  'Turan',
  'Ülviyyə',
  'Vüsal',
  'Yusif',
  'Zəhra'
];

const lastNames = [
  'Hüseynova',
  'Hyatt',
  'Məmmədov',
  'Abbasova',
  'Nəcəfov',
  'Kərimova',
  'Əliyev',
  'Quliyeva',
  'Rzayev',
  'İsmayılova',
  'Səfərov',
  'Həsənli',
  'Babayev',
  'Mehdiyeva',
  'Cəfərov',
  'Mustafayeva'
];

const companies = ['NT Retail', 'MIB POS', 'Demo Tech', 'Caspian Trade', 'Baku Market'];
const positions = ['Menecer', 'Mühasib', 'Satış mütəxəssisi', 'Direktor', 'Satınalma mütəxəssisi'];
const cities = ['Bakı', 'Sumqayıt', 'Gəncə', 'Şəki', 'Lənkəran'];

const initialCustomers: Customer[] = Array.from({ length: 32 }, (_, index) => {
  const firstName = firstNames[index % firstNames.length];
  const lastName = lastNames[index % lastNames.length];
  const city = cities[index % cities.length];
  const address = {
    line1: `${index + 1} Nizami küçəsi`,
    line2: '',
    country: 'az',
    region: city,
    city,
    postalCode: `AZ${String(1000 + index)}`,
    shortAddress: `${city}, Nizami küçəsi ${index + 1}`
  };

  return {
    id: index + 1,
    firstName,
    lastName,
    email: `customer${String(index + 1).padStart(2, '0')}@demo-tech.az`,
    phone: `+99450${String(1000000 + index + 1)}`,
    company: companies[index % companies.length],
    position: positions[index % positions.length],
    source: index % 3 === 0 ? 'social' : 'recommendation',
    address: { ...address },
    billingAddress: { ...address },
    status: index % 6 === 0 ? 'inactive' : 'active',
    verified: index % 4 !== 0,
    avatarName: null,
    createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString()
  };
});

const customerRecords = readLocalRecords(STORAGE_KEY, initialCustomers);

export async function getCustomerRecords(): Promise<CustomersResponse> {
  return {
    success: true,
    message: 'Customers loaded',
    customers: [...customerRecords],
    total: customerRecords.length
  };
}

export async function createCustomerRecord(
  values: CreateCustomerPayload
): Promise<CustomerResponse> {
  const { password: _password, billingSameAsAddress, ...customerValues } = values;
  const customer: Customer = {
    ...customerValues,
    id: customerRecords.reduce((largestId, item) => Math.max(largestId, item.id), 0) + 1,
    billingAddress: billingSameAsAddress
      ? { ...customerValues.address }
      : customerValues.billingAddress,
    verified: true,
    createdAt: new Date().toISOString()
  };

  customerRecords.unshift(customer);
  saveLocalRecords(STORAGE_KEY, customerRecords);

  return {
    success: true,
    message: 'Customer created',
    customer
  };
}

export async function updateCustomerRecord(
  id: number,
  values: UpdateCustomerPayload
): Promise<CustomerResponse> {
  const index = customerRecords.findIndex((customer) => customer.id === id);
  if (index === -1) return { success: false, message: 'Customer not found' };

  const { password: _password, billingSameAsAddress, ...customerValues } = values;
  const currentCustomer = customerRecords[index];
  const customer: Customer = {
    ...currentCustomer,
    ...customerValues,
    id,
    billingAddress: billingSameAsAddress
      ? { ...customerValues.address }
      : customerValues.billingAddress
  };

  customerRecords[index] = customer;
  saveLocalRecords(STORAGE_KEY, customerRecords);
  return { success: true, message: 'Customer updated', customer };
}

export async function setCustomerVerifiedRecord(
  id: number,
  verified: boolean
): Promise<CustomerResponse> {
  const customer = customerRecords.find((item) => item.id === id);
  if (!customer) return { success: false, message: 'Customer not found' };

  customer.verified = verified;
  saveLocalRecords(STORAGE_KEY, customerRecords);
  return { success: true, message: 'Customer verification updated', customer: { ...customer } };
}

export async function deleteCustomerRecord(id: number): Promise<CustomerDeleteResponse> {
  const index = customerRecords.findIndex((customer) => customer.id === id);
  if (index === -1) return { success: false, message: 'Customer not found', id };

  customerRecords.splice(index, 1);
  saveLocalRecords(STORAGE_KEY, customerRecords);
  return { success: true, message: 'Customer deleted', id };
}
