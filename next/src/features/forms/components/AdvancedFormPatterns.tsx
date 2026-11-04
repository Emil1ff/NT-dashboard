'use client';

import * as React from 'react';
import { useStore } from '@tanstack/react-form';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { Button } from '@shared/components/ui/Button';
import { Field, FieldError, FieldGroup } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { Separator } from '@shared/components/ui/Separator';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import { toast } from 'sonner';
import { useAppForm } from '@shared/lib/form';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type AdvancedFormValues = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  team: {
    name: string;
    size: number;
  };
  members: Array<{ name: string; role: string }>;
  country: string;
  state: string;
};

// ---------------------------------------------------------------------------
// Country / State data
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Form-level Zod schema (cross-field validation on submit)
// ---------------------------------------------------------------------------

function createAdvancedSchema(t: (key: TranslationKey) => string) {
  return z.object({
    username: z.string().min(3, t('forms.validation.usernameMin')),
    email: z.string().email(t('forms.validation.email')),
    password: z.string().min(8, t('forms.validation.passwordMin')),
    confirmPassword: z.string().min(1, t('forms.validation.confirmPassword')),
    team: z.object({
      name: z.string().min(2, t('forms.validation.teamNameMin')),
      size: z
        .number()
        .min(1, t('forms.validation.teamSizeMin'))
        .max(100, t('forms.validation.teamSizeMax'))
    }),
    members: z
      .array(
        z.object({
          name: z.string().min(1, t('forms.validation.memberName')),
          role: z.string().min(1, t('forms.validation.memberRole'))
        })
      )
      .min(1, t('forms.validation.membersMin')),
    country: z.string().min(1, t('forms.validation.country')),
    state: z.string().min(1, t('forms.validation.state'))
  });
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdvancedFormPatterns() {
  const { t } = useI18n();
  const advancedSchema = createAdvancedSchema(t);
  const countryStateMap: Record<string, { value: string; label: string }[]> = {
    us: [
      { value: 'ca', label: t('forms.location.california') },
      { value: 'ny', label: t('forms.location.newYork') },
      { value: 'tx', label: t('forms.location.texas') }
    ],
    uk: [
      { value: 'ldn', label: t('forms.location.london') },
      { value: 'mnc', label: t('forms.location.manchester') },
      { value: 'brm', label: t('forms.location.birmingham') }
    ],
    au: [
      { value: 'nsw', label: t('forms.location.newSouthWales') },
      { value: 'vic', label: t('forms.location.victoria') },
      { value: 'qld', label: t('forms.location.queensland') }
    ]
  };
  const countryOptions = [
    { value: 'us', label: t('forms.location.unitedStates') },
    { value: 'uk', label: t('forms.location.unitedKingdom') },
    { value: 'au', label: t('forms.location.australia') }
  ];

  const form = useAppForm({
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      team: {
        name: '',
        size: 1
      },
      members: [{ name: '', role: '' }],
      country: '',
      state: ''
    } as AdvancedFormValues,
    validators: {
      onSubmit: advancedSchema
    },
    onSubmit: () => {
      toast.success(t('forms.advanced.success'));
    }
  });

  // Read current country reactively for dependent state field
  const selectedCountry = useStore(form.store, (s) => s.values.country);
  const stateOptions = countryStateMap[selectedCountry] ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-2xl font-bold'>{t('forms.advanced.title')}</CardTitle>
        <p className='text-muted-foreground'>{t('forms.advanced.description')}</p>
      </CardHeader>
      <CardContent>
        <form
          className='space-y-6'
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          {/* ─── Section 1: Account ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>{t('forms.advanced.accountTitle')}</h3>
            <p className='text-muted-foreground text-sm'>
              {t('forms.advanced.accountDescription')}
            </p>
          </div>

          <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            {/* Username — async validation (spinner built into TextField) */}
            <form.AppField
              name='username'
              asyncDebounceMs={500}
              validators={{
                onChangeAsync: async ({ value }) => {
                  if (!value || value.length < 3) return undefined;
                  await new Promise((r) => setTimeout(r, 500));
                  if (value === 'admin' || value === 'test') {
                    return { message: t('forms.validation.usernameTaken') };
                  }
                  return undefined;
                }
              }}
              children={(field) => (
                <field.TextField
                  label={t('forms.field.username')}
                  required
                  placeholder={t('forms.placeholder.username')}
                />
              )}
            />

            <form.AppField
              name='email'
              children={(field) => (
                <field.TextField
                  label={t('forms.field.email')}
                  required
                  type='email'
                  placeholder='you@example.com'
                />
              )}
            />

            <form.AppField
              name='password'
              children={(field) => (
                <field.TextField
                  label={t('forms.field.password')}
                  required
                  type='password'
                  placeholder={t('forms.placeholder.password')}
                />
              )}
            />

            {/* Confirm Password — linked validation via onChangeListenTo */}
            <form.AppField
              name='confirmPassword'
              validators={{
                onChangeListenTo: ['password'],
                onChange: ({ value, fieldApi }) => {
                  const password = fieldApi.form.getFieldValue('password');
                  if (value && value !== password) {
                    return { message: t('forms.validation.passwordMismatch') };
                  }
                  return undefined;
                }
              }}
              children={(field) => (
                <field.TextField
                  label={t('forms.field.confirmPassword')}
                  required
                  type='password'
                  placeholder={t('forms.placeholder.confirmPassword')}
                />
              )}
            />
          </FieldGroup>

          <Separator />

          {/* ─── Section 2: Team Info (nested objects) ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>{t('forms.advanced.teamTitle')}</h3>
            <p className='text-muted-foreground text-sm'>{t('forms.advanced.teamDescription')}</p>
          </div>

          <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <form.AppField
              name='team.name'
              children={(field) => (
                <field.TextField
                  label={t('forms.field.teamName')}
                  required
                  placeholder={t('forms.placeholder.teamName')}
                />
              )}
            />
            <form.AppField
              name='team.size'
              children={(field) => (
                <field.TextField
                  label={t('forms.field.teamSize')}
                  required
                  type='number'
                  min={1}
                  max={100}
                  placeholder='1-100'
                />
              )}
            />
          </FieldGroup>

          <Separator />

          {/* ─── Section 3: Members (dynamic array rows — raw form.Field) ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>{t('forms.advanced.membersTitle')}</h3>
            <p className='text-muted-foreground text-sm'>
              {t('forms.advanced.membersDescription')}
            </p>
          </div>

          <form.Field
            name='members'
            mode='array'
            children={(field) => (
              <div className='space-y-3'>
                {field.state.value.map((_, i) => (
                  <div key={i} className='flex items-start gap-2'>
                    <form.Field
                      name={`members[${i}].name`}
                      children={(subField) => {
                        const isSubInvalid =
                          subField.state.meta.isTouched && !subField.state.meta.isValid;
                        return (
                          <Field className='flex-1' data-invalid={isSubInvalid}>
                            <Input
                              id={`member-name-${i}`}
                              name={subField.name}
                              placeholder={t('forms.placeholder.memberName')}
                              value={subField.state.value}
                              onChange={(e) => subField.handleChange(e.target.value)}
                              onBlur={subField.handleBlur}
                              aria-label={t('forms.aria.memberName', { index: i + 1 })}
                              aria-invalid={isSubInvalid}
                              aria-describedby={isSubInvalid ? `member-name-${i}-error` : undefined}
                            />
                            {isSubInvalid && (
                              <FieldError
                                id={`member-name-${i}-error`}
                                errors={subField.state.meta.errors}
                              />
                            )}
                          </Field>
                        );
                      }}
                    />
                    <form.Field
                      name={`members[${i}].role`}
                      children={(subField) => {
                        const isSubInvalid =
                          subField.state.meta.isTouched && !subField.state.meta.isValid;
                        return (
                          <Field className='flex-1' data-invalid={isSubInvalid}>
                            <Input
                              id={`member-role-${i}`}
                              name={subField.name}
                              placeholder={t('forms.placeholder.memberRole')}
                              value={subField.state.value}
                              onChange={(e) => subField.handleChange(e.target.value)}
                              onBlur={subField.handleBlur}
                              aria-label={t('forms.aria.memberRole', { index: i + 1 })}
                              aria-invalid={isSubInvalid}
                              aria-describedby={isSubInvalid ? `member-role-${i}-error` : undefined}
                            />
                            {isSubInvalid && (
                              <FieldError
                                id={`member-role-${i}-error`}
                                errors={subField.state.meta.errors}
                              />
                            )}
                          </Field>
                        );
                      }}
                    />
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      onClick={() => field.removeValue(i)}
                      aria-label={t('forms.aria.removeMember', { index: i + 1 })}
                    >
                      <Icons.close className='h-4 w-4' />
                    </Button>
                  </div>
                ))}
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => field.pushValue({ name: '', role: '' })}
                >
                  <Icons.add className='mr-2 h-4 w-4' /> {t('forms.action.addMember')}
                </Button>
                {field.state.value.length > 0 && (
                  <div className='flex flex-wrap gap-1'>
                    {field.state.value
                      .filter((m) => m.name)
                      .map((m, idx) => (
                        <Badge key={idx} variant='secondary'>
                          {m.name}
                          {m.role ? ` (${m.role})` : ''}
                        </Badge>
                      ))}
                  </div>
                )}
              </div>
            )}
          />

          <Separator />

          {/* ─── Section 4: Preferences (listeners / side effects) ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>{t('forms.advanced.preferencesTitle')}</h3>
            <p className='text-muted-foreground text-sm'>
              {t('forms.advanced.preferencesDescription')}
            </p>
          </div>

          <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <form.AppField
              name='country'
              listeners={{
                onChange: ({ fieldApi }) => {
                  fieldApi.form.setFieldValue('state', '');
                }
              }}
              children={(field) => (
                <field.SelectField
                  label={t('forms.field.country')}
                  required
                  options={countryOptions}
                  placeholder={t('forms.placeholder.country')}
                />
              )}
            />
            <form.AppField
              name='state'
              children={(field) => (
                <field.SelectField
                  label={t('forms.field.state')}
                  required
                  options={stateOptions}
                  placeholder={
                    selectedCountry
                      ? t('forms.placeholder.state')
                      : t('forms.placeholder.countryFirst')
                  }
                />
              )}
            />
          </FieldGroup>

          <Separator />

          {/* ─── Submit ─── */}
          <div className='flex gap-4 pt-2'>
            <Button type='button' variant='outline' onClick={() => form.reset()} className='flex-1'>
              {t('forms.action.reset')}
            </Button>
            <form.AppForm>
              <form.SubmitButton className='flex-1'>
                {t('forms.action.registerTeam')}
              </form.SubmitButton>
            </form.AppForm>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
