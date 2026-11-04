import { Navigate } from 'react-router-dom';
import { getBusinessModuleMetadata } from '@features/navigation/components/BusinessModuleRoute';

const route = '/dashboard/purchases';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  return <Navigate to='/dashboard/purchases/list' replace />;
}
