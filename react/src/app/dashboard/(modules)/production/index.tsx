import { Navigate } from 'react-router-dom';
import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/production';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  return <Navigate to='/dashboard/production/orders' replace />;
}
