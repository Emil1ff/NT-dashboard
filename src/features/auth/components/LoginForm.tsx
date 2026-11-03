'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { login, selectAuthError, selectAuthStatus } from '@core/store/slices/authSlice';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppForm } from '@shared/lib/form';
import { BrandLogo } from '@shared/components/BrandLogo';
import { LoginCopyright } from '@features/auth/components/LoginCopyright';
import { Card } from '@shared/components/ui/Card';
import { FieldGroup } from '@shared/components/ui/Field';
import { Button } from '@shared/components/ui/Button';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import { Icons } from '@shared/components/Icons';
import { Alert, AlertDescription } from '@shared/components/ui/Alert';
import type { LoginPayload } from '@services/api/auth/authTypes';
import { createLoginSchema } from '@features/auth/schemas/loginSchema';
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

  const form = useAppForm({
    defaultValues: {
      email: demoMode ? demoCredentials.email : '',
      password: demoMode ? demoCredentials.password : ''
    },
    validators: { onSubmit: createLoginSchema(t('auth.invalidEmail'), t('auth.requiredPassword')) },
    onSubmit: async ({ value }) => {
      await signIn(value);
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
              void form.handleSubmit();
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
            {error && (
              <Alert variant='destructive' className='mt-5'>
                <Icons.alertCircle />
                <AlertDescription>{t('auth.failed')}</AlertDescription>
              </Alert>
            )}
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
          {/* {demoMode && (
            <div className={styles.demo}>
              <p className={styles.demoHeader}>
                <Icons.badgeCheck />
                {t('auth.demoBadge')}
              </p>
              <LoadingButton
                className={styles.demoAction}
                variant='outline'
                type='button'
                loading={status === 'loading'}
                disabled={isPending}
                loadingLabel={t('auth.signingIn')}
                onClick={() => void signIn(demoCredentials)}
              >
                {t('auth.demoAction')}
                <Icons.arrowRight />
              </LoadingButton>
            </div>
          )} */}
          <LoginCopyright initialYear={copyrightYear} />
        </Card>
      </section>
    </LoginExperience>
  );
}
