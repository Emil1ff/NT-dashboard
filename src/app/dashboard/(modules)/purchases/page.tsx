import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: Alışlar' };

export default function Page() {
  redirect('/dashboard/purchases/list');
}
