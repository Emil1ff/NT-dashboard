'use client';

import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { login, selectAuthError, selectAuthStatus } from '@core/store/slices/authSlice';
import { useI18n } from '@core/i18n/I18nProvider';
import { LanguageSwitcher } from '@core/layout/LanguageSwitcher';
import { ThemeModeToggle } from '@shared/components/themes/ThemeModeToggle';
import { useAppForm } from '@shared/lib/form';
import { FieldGroup } from '@shared/components/ui/Field';
import { Icons } from '@shared/components/Icons';
import { Alert, AlertDescription } from '@shared/components/ui/Alert';
import { createLoginSchema } from '@features/auth/schemas/loginSchema';

export function LoginForm({ demoMode }: { demoMode: boolean }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const status = useAppSelector(selectAuthStatus);
  const error = useAppSelector(selectAuthError);
  const { t } = useI18n();
  const form = useAppForm({
    defaultValues: { email: demoMode ? 'demo@nt.local' : '', password: demoMode ? 'demo123' : '' },
    validators: { onSubmit: createLoginSchema(t('auth.invalidEmail'), t('auth.requiredPassword')) },
    onSubmit: async ({ value }) => {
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
    <main className='bg-muted/30 flex min-h-svh flex-col'>
      <header className='flex items-center justify-between gap-4 px-6 py-5'>
        <span className='flex items-center gap-2 font-semibold'>
          <Icons.inventory className='text-primary size-6' />
          NT Dashboard
        </span>
        <div className='flex items-center gap-1'>
          <LanguageSwitcher />
          <ThemeModeToggle />
        </div>
      </header>
      <div className='flex flex-1 items-center justify-center px-4 pb-16'>
        <section
          aria-labelledby='login-title'
          className='bg-card w-full max-w-md rounded-2xl border p-6 shadow-sm sm:p-8'
        >
          <div className='bg-primary/10 text-primary mb-6 flex size-12 items-center justify-center rounded-xl'>
            <Icons.lock className='size-6' />
          </div>
          <h1 id='login-title' className='text-2xl font-semibold tracking-tight'>
            {t('auth.title')}
          </h1>
          <p className='text-muted-foreground mt-2 text-sm'>
            {t(demoMode ? 'auth.demoDescription' : 'auth.description')}
          </p>
          <form
            className='mt-6 space-y-5'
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
                    required
                    disabled={status === 'loading'}
                  />
                )}
              />
              <form.AppField
                name='password'
                children={(field) => (
                  <field.TextField
                    label={t('auth.password')}
                    type='password'
                    autoComplete={demoMode ? 'off' : 'current-password'}
                    required
                    disabled={status === 'loading'}
                  />
                )}
              />
            </FieldGroup>
            {error && (
              <Alert variant='destructive'>
                <Icons.alertCircle />
                <AlertDescription>{t('auth.failed')}</AlertDescription>
              </Alert>
            )}
            <form.AppForm>
              <form.SubmitButton size='lg' className='w-full' loadingLabel={t('auth.signingIn')}>
                <Icons.login />
                {t('auth.signIn')}
              </form.SubmitButton>
            </form.AppForm>
          </form>
          {demoMode && (
            <p className='text-muted-foreground mt-5 text-center text-xs'>{t('auth.demoHint')}</p>
          )}
        </section>
      </div>
    </main>
  );
}
