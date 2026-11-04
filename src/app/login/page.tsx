import { redirect } from 'next/navigation';
import { getCurrentUser } from '@services/api/auth/authApi';
import { getCopyrightYear } from '@features/auth/utils/getCopyrightYear';
import { LoginForm } from '@features/auth/components/LoginForm';
import { getServerI18n } from '@core/i18n/serverI18n';

export async function generateMetadata() {
  const { t } = await getServerI18n();
  return { title: t('auth.title') };
}

export default async function LoginPage() {
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect('/dashboard/overview');
  const copyrightYear = getCopyrightYear();
  return <LoginForm demoMode={process.env.AUTH_MODE !== 'api'} copyrightYear={copyrightYear} />;
}
