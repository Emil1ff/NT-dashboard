import { redirect } from 'next/navigation';
import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/sales-returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  redirect('/dashboard/sales-returns/list');
}
