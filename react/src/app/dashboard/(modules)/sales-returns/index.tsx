import { Navigate } from 'react-router-dom';
import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/sales-returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  return <Navigate to='/dashboard/sales-returns/list' replace />;
}
