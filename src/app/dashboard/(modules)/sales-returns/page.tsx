import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: Satış Qaytarma' };

export default function Page() {
  redirect('/dashboard/sales-returns/list');
}
