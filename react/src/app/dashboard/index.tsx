import { Navigate } from 'react-router-dom';

export default function DashboardHomePage() {
  return <Navigate to='/dashboard/overview' replace />;
}
