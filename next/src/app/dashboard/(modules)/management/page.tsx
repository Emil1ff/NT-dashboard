import { redirect } from 'next/navigation';
import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/management';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  redirect('/dashboard/users');
}
