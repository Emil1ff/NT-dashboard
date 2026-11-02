import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: Anbar' };

export default function Page() {
  redirect('/dashboard/warehouse/warehouses');
}
