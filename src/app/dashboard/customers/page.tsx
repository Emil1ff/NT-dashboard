import type { Metadata } from 'next';
import { CustomerPage } from '@features/customer/components/CustomerPage';
import { CustomerProvider } from '@features/customer/components/CustomerProvider';
import { getCustomers } from '@services/api/customer/customerApi';

export const metadata: Metadata = {
  title: 'Dashboard: Müştərilər'
};

export default async function CustomersPage() {
  const data = await getCustomers();

  return (
    <CustomerProvider data={data}>
      <CustomerPage />
    </CustomerProvider>
  );
}
