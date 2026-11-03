import { redirect } from 'next/navigation';
import { getCurrentUser } from '@services/api/auth/authApi';
import { getCopyrightYear } from '@features/auth/utils/getCopyrightYear';
import { LoginForm } from '@features/auth/components/LoginForm';

export const metadata = { title: 'Daxil ol' };

export default async function LoginPage() {
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect('/dashboard/overview');
  const copyrightYear = getCopyrightYear();
  return <LoginForm demoMode={process.env.AUTH_MODE !== 'api'} copyrightYear={copyrightYear} />;
}
