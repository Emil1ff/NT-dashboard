import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: Kataloq' };

export default function Page() {
  redirect('/dashboard/catalog/weight-units');
}
