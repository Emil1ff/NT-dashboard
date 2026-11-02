import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: Marketing' };

export default function Page() {
  redirect('/dashboard/marketing/coupons');
}
