import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: İstehsal' };

export default function Page() {
  redirect('/dashboard/production/orders');
}
