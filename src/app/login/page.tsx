import { redirect } from 'next/navigation';
import { getCurrentUser } from '@services/api/auth/authApi';
import { LoginForm } from '@features/auth/components/LoginForm';

export const metadata = { title: 'Daxil ol | NT Dashboard' };

export default async function LoginPage() {
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect('/dashboard/overview');
  return <LoginForm demoMode={process.env.AUTH_MODE !== 'api'} />;
}
