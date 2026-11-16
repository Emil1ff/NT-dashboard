'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { login, selectAuthError, selectAuthStatus } from '@core/store/slices/authSlice';
import { Alert, AlertDescription } from '@shared/components/ui/Alert';
import { BrandLogo } from '@shared/components/BrandLogo';
import { Button } from '@shared/components/ui/Button';
import { Card } from '@shared/components/ui/Card';
import { FieldGroup } from '@shared/components/ui/Field';
import { Icons } from '@shared/components/Icons';
import { useAppForm } from '@shared/lib/form';
import { LoginCopyright } from '@features/platform/auth/components/LoginCopyright';
import { LoginExperience } from '@features/platform/auth/components/LoginExperience';
import { createLoginSchema } from '@features/platform/auth/schemas/loginSchema';
import type { LoginPayload } from '@services/api/auth/authTypes';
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
  const isPending = status === 'loading' || status === 'authenticated';
  const form = useAppForm({
    defaultValues: demoMode
      ? demoCredentials
      : ({ email: '', password: '' } satisfies LoginPayload),
    validators: {
      onSubmit: createLoginSchema(t('auth.email'), t('auth.password'))
    },
    onSubmit: async ({ value }) => {
      if (isPending) return;
      try {
        await dispatch(login(value)).unwrap();
        router.replace('/dashboard/overview');
        router.refresh();
      } catch {
        // The auth slice owns the error shown below.
      }
    }
  });

  return (
    <LoginExperience>
      <section aria-label={t('auth.title')} className={styles.formContent}>
        <Card className={styles.loginCard}>
          <div className={styles.formBrand}>
            <BrandLogo className={styles.brandLogo} preload />
          </div>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label={t('auth.email')}
                    type='email'
                    autoComplete='username'
                    placeholder='name@company.com'
                    required
                    disabled={isPending}
                  />
                )}
              />
              <div className={styles.passwordField}>
                <form.AppField
                  name='password'
                  children={(field) => (
                    <field.TextField
                      label={t('auth.password')}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={demoMode ? 'off' : 'current-password'}
                      placeholder='••••••••'
                      required
                      disabled={isPending}
                    />
                  )}
                />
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
            {error ? (
              <Alert variant='destructive' className='mt-5'>
                <Icons.alertCircle />
                <AlertDescription>{t('auth.failed')}</AlertDescription>
              </Alert>
            ) : null}
            <form.AppForm>
              <form.SubmitButton
                size='lg'
                className={styles.submitButton}
                disabled={isPending}
                loadingLabel={t('auth.signingIn')}
              >
                {t('auth.signIn')}
                <Icons.arrowRight />
              </form.SubmitButton>
            </form.AppForm>
          </form>
          <LoginCopyright initialYear={copyrightYear} />
        </Card>
      </section>
    </LoginExperience>
  );
}
