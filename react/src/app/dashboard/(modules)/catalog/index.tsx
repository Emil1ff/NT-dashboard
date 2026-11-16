import { Navigate } from 'react-router-dom';
import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/catalog';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  return <Navigate to='/dashboard/catalog/weight-units' replace />;
}
