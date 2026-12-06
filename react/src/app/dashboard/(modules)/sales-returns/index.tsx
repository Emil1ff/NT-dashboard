import { Navigate } from 'react-router-dom';
import { useAccess } from '@core/access/AccessProvider';
import { getBusinessModuleMetadata } from '@features/platform/navigation/components/BusinessModuleRoute';

const route = '/dashboard/sales-returns';

export async function generateMetadata() {
  return getBusinessModuleMetadata(route);
}

export default function Page() {
  const { canNavigate } = useAccess();
  if (canNavigate('sale_return.view') || canNavigate('sale_return.create')) {
    return <Navigate to='/dashboard/sales-returns/list' replace />;
  }
  return <Navigate to='/dashboard/sales-returns/requests' replace />;
}
