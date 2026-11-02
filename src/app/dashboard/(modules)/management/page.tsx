import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: İdarəetmə' };

export default function Page() {
  redirect('/dashboard/users');
}
