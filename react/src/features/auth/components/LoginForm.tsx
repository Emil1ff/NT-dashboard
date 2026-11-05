'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { login, selectAuthError, selectAuthStatus } from '@core/store/slices/authSlice';
import { useI18n } from '@core/i18n/I18nProvider';
import { BrandLogo } from '@shared/components/BrandLogo';
import { LoginCopyright } from '@features/auth/components/LoginCopyright';
import { Card } from '@shared/components/ui/Card';
import { Field, FieldGroup, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import { Button } from '@shared/components/ui/Button';
import { Icons } from '@shared/components/Icons';
import { Alert, AlertDescription } from '@shared/components/ui/Alert';
import type { LoginPayload } from '@services/api/auth/authTypes';
import { LoginExperience } from '@features/auth/components/LoginExperience';
import styles from './loginExperience.module.css';

const demoCredentials: LoginPayload = { email: 'demo@nt.local', password: 'demo123' };

export function LoginForm({
  demoMode,
  copyrightYear
}: {
  demoMode: boolean;
  copyrightYear: number;
}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);
  const error = useAppSelector(selectAuthError);
  const { t } = useI18n();
  const [showPassword, setShowPassword] = useState(false);
  const [credentials, setCredentials] = useState<LoginPayload>(() =>
    demoMode ? demoCredentials : { email: '', password: '' }
  );
  const isPending = status === 'loading' || status === 'authenticated';

  async function signIn(value: LoginPayload) {
    if (isPending) return;
    try {
      await dispatch(login(value)).unwrap();
      router.replace('/dashboard/overview');
      router.refresh();
    } catch {
      // The auth slice owns the error shown below.
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (event.currentTarget.reportValidity()) void signIn(credentials);
  }

  return (
    <LoginExperience>
      <section aria-label={t('auth.title')} className={styles.formContent}>
        <Card className={styles.loginCard}>
          <div className={styles.formBrand}>
            <BrandLogo className={styles.brandLogo} preload />
          </div>
          <form className={styles.form} onSubmit={submit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor='email'>{t('auth.email')} *</FieldLabel>
                <Input
                  id='email'
                  name='email'
                  type='email'
                  autoComplete='username'
                  placeholder='name@company.com'
                  value={credentials.email}
                  required
                  disabled={isPending}
                  onChange={(event) =>
                    setCredentials((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </Field>
              <div className={styles.passwordField}>
                <Field>
                  <FieldLabel htmlFor='password'>{t('auth.password')} *</FieldLabel>
                  <Input
                    id='password'
                    name='password'
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={demoMode ? 'off' : 'current-password'}
                    placeholder='••••••••'
                    value={credentials.password}
                    required
                    disabled={isPending}
                    onChange={(event) =>
                      setCredentials((current) => ({ ...current, password: event.target.value }))
                    }
                  />
                </Field>
                <Button
                  className={styles.passwordToggle}
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
                  aria-controls='password'
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <Icons.eyeOff /> : <Icons.eye />}
                </Button>
              </div>
            </FieldGroup>
            {error && (
              <Alert variant='destructive' className='mt-5'>
                <Icons.alertCircle />
                <AlertDescription>{t('auth.failed')}</AlertDescription>
              </Alert>
            )}
            <LoadingButton
              type='submit'
              size='lg'
              className={styles.submitButton}
              disabled={isPending}
              loading={isPending}
              loadingLabel={t('auth.signingIn')}
            >
              {t('auth.signIn')}
              <Icons.arrowRight />
            </LoadingButton>
          </form>
          <LoginCopyright initialYear={copyrightYear} />
        </Card>
      </section>
    </LoginExperience>
  );
}
