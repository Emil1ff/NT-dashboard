import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import { getCopyrightYear } from '@features/platform/auth/utils/getCopyrightYear';
import { LoginForm } from '@features/platform/auth/components/LoginForm';
import { isPosConfigured } from '@services/api/pos/posClient';

export default function LoginPage() {
  const user = useAppSelector(selectCurrentUser);
  const { t } = useI18n();
  useEffect(() => {
    document.title = t('auth.title');
  }, [t]);
  if (user) return <Navigate to='/dashboard/overview' replace />;
  return <LoginForm demoMode={!isPosConfigured()} copyrightYear={getCopyrightYear()} />;
}
