'use client';

import * as React from 'react';
import { useStore } from '@tanstack/react-form';
import * as z from 'zod';
import { useAppForm } from '@shared/lib/form';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { FieldGroup } from '@shared/components/ui/Field';
import { Badge } from '@shared/components/ui/Badge';
import { Separator } from '@shared/components/ui/Separator';
import { ToggleGroupItem } from '@shared/components/ui/ToggleGroup';
import type { DateRange } from 'react-day-picker';
import { Icons } from '@shared/components/Icons';
import {
  useSharedI18n,
  type SharedTranslationKey
} from '@shared/components/i18n/SharedI18nProvider';

// Schema — validated on submit, errors display next to each field
function createDemoFormSchema(t: (key: SharedTranslationKey) => string) {
  return z.object({
    name: z.string().min(2, t('forms.demo.validation.name')),
    email: z.email(t('forms.demo.validation.email')),
    age: z
      .number({ error: t('forms.demo.validation.ageRequired') })
      .min(18, t('forms.demo.validation.ageMin')),
    password: z.string().min(8, t('forms.demo.validation.password')),
    phone: z.string().min(10, t('forms.demo.validation.phone')),
    website: z.string().url(t('forms.demo.validation.url')).or(z.literal('')),
    bio: z.string().min(10, t('forms.demo.validation.bio')),
    country: z.string().min(1, t('forms.demo.validation.country')),
    framework: z.string().min(1, t('forms.demo.validation.framework')),
    interests: z.array(z.string()).min(1, t('forms.demo.validation.interests')),
    gender: z.string().min(1, t('forms.demo.validation.gender')),
    newsletter: z.boolean(),
    rating: z.number().min(0).max(10),
    birthDate: z.date().optional(),
    dateRange: z.any().optional(),
    eventTime: z.string().optional(),
    favoriteColor: z.string().optional(),
    otp: z.string().min(6, t('forms.demo.validation.otp')),
    formatting: z.array(z.string()).optional(),
    tags: z.array(z.string()).min(1, t('forms.demo.validation.tags')),
    terms: z.boolean().refine((value) => value === true, t('forms.demo.validation.terms')),
    avatar: z.array(z.any()).optional()
  });
}

const frameworkOptions = [
  { value: 'next', label: 'Next.js' },
  { value: 'remix', label: 'Remix' },
  { value: 'astro', label: 'Astro' },
  { value: 'nuxt', label: 'Nuxt' },
  { value: 'svelte', label: 'SvelteKit' },
  { value: 'angular', label: 'Angular' }
];

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className='space-y-1'>
      <Separator />
      <h3 className='text-muted-foreground pt-2 text-sm font-medium tracking-wide uppercase'>
        {children}
      </h3>
    </div>
  );
}

// ─── Form ───

type DemoFormValues = {
  name: string;
  email: string;
  age?: number;
  password: string;
  phone: string;
  website: string;
  bio: string;
  country: string;
  framework: string;
  interests: string[];
  gender: string;
  newsletter: boolean;
  rating: number;
  birthDate?: Date;
  dateRange?: DateRange;
  eventTime?: string;
  favoriteColor?: string;
  otp: string;
  formatting?: string[];
  tags: string[];
  terms: boolean;
  avatar?: File[];
};

export default function DemoForm() {
  const { t } = useSharedI18n();
  const demoFormSchema = createDemoFormSchema(t);
  const countryOptions = [
    { value: 'us', label: t('forms.demo.country.unitedStates') },
    { value: 'ca', label: t('forms.demo.country.canada') },
    { value: 'uk', label: t('forms.demo.country.unitedKingdom') },
    { value: 'au', label: t('forms.demo.country.australia') },
    { value: 'de', label: t('forms.demo.country.germany') },
    { value: 'fr', label: t('forms.demo.country.france') }
  ];
  const interestOptions = [
    { value: 'technology', label: t('forms.demo.interest.technology') },
    { value: 'sports', label: t('forms.demo.interest.sports') },
    { value: 'music', label: t('forms.demo.interest.music') },
    { value: 'travel', label: t('forms.demo.interest.travel') },
    { value: 'cooking', label: t('forms.demo.interest.cooking') },
    { value: 'reading', label: t('forms.demo.interest.reading') }
  ];
  const genderOptions = [
    { value: 'male', label: t('forms.demo.gender.male') },
    { value: 'female', label: t('forms.demo.gender.female') },
    { value: 'other', label: t('forms.demo.gender.other') },
    { value: 'prefer-not-to-say', label: t('forms.demo.gender.preferNot') }
  ];

  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      age: undefined,
      password: '',
      phone: '',
      website: '',
      bio: '',
      country: '',
      framework: '',
      interests: [],
      gender: '',
      newsletter: false,
      rating: 5,
      birthDate: undefined,
      dateRange: undefined,
      eventTime: '',
      favoriteColor: '#6366f1',
      otp: '',
      formatting: [],
      tags: [],
      terms: false,
      avatar: []
    } as DemoFormValues,
    validators: {
      onSubmit: demoFormSchema
    },
    onSubmit: () => {
      alert(t('forms.demo.success'));
    }
  });

  const formValues = useStore(form.store, (s) => s.values);
  const isSubmitting = useStore(form.store, (s) => s.isSubmitting);

  return (
    <div className='grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]'>
      <Card>
        <CardHeader>
          <CardTitle className='text-2xl font-bold'>{t('forms.demo.title')}</CardTitle>
          <p className='text-muted-foreground'>{t('forms.demo.description')}</p>
        </CardHeader>
        <CardContent>
          <form
            className='space-y-6'
            noValidate
            aria-busy={isSubmitting}
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            {/* ─── TEXT INPUTS ─── */}
            <SectionTitle>{t('forms.demo.section.text')}</SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label={t('forms.demo.field.name')}
                    required
                    placeholder={t('forms.demo.placeholder.name')}
                  />
                )}
              />

              {/* Async validation: simulated server-side email check */}
              <form.AppField
                name='email'
                asyncDebounceMs={500}
                validators={{
                  onChangeAsync: async ({ value }) => {
                    if (!value || value.length < 3) return undefined;
                    await new Promise((r) => setTimeout(r, 500));
                    if (value === 'taken@example.com') {
                      return { message: t('forms.demo.validation.emailTaken') };
                    }
                    return undefined;
                  }
                }}
                children={(field) => (
                  <field.TextField
                    label={t('forms.demo.field.email')}
                    required
                    type='email'
                    placeholder='john@example.com'
                  />
                )}
              />

              <form.AppField
                name='password'
                children={(field) => (
                  <field.TextField
                    label={t('forms.demo.field.password')}
                    required
                    type='password'
                    placeholder={t('forms.demo.placeholder.password')}
                  />
                )}
              />

              <form.AppField
                name='age'
                children={(field) => (
                  <field.TextField
                    label={t('forms.demo.field.age')}
                    required
                    type='number'
                    min={18}
                    max={100}
                    placeholder='18'
                  />
                )}
              />

              <form.AppField
                name='phone'
                children={(field) => (
                  <field.TextField
                    label={t('forms.demo.field.phone')}
                    required
                    type='tel'
                    placeholder='+1 (555) 000-0000'
                  />
                )}
              />

              <form.AppField
                name='website'
                children={(field) => (
                  <field.TextField
                    label={t('forms.demo.field.website')}
                    type='url'
                    placeholder='https://example.com'
                  />
                )}
              />
            </FieldGroup>

            {/* ─── TEXTAREA ─── */}
            <form.AppField
              name='bio'
              children={(field) => (
                <field.TextareaField
                  label={t('forms.demo.field.bio')}
                  required
                  placeholder={t('forms.demo.placeholder.bio')}
                  maxLength={500}
                  rows={4}
                  showCount
                />
              )}
            />

            {/* ─── SELECT & COMBOBOX ─── */}
            <SectionTitle>{t('forms.demo.section.select')}</SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='country'
                children={(field) => (
                  <field.SelectField
                    label={t('forms.demo.field.country')}
                    required
                    options={countryOptions}
                    placeholder={t('forms.demo.placeholder.country')}
                  />
                )}
              />

              <form.AppField
                name='framework'
                children={(field) => (
                  <field.ComboboxField
                    label={t('forms.demo.field.framework')}
                    required
                    description={t('forms.demo.description.searchable')}
                    options={frameworkOptions}
                    placeholder={t('forms.demo.placeholder.framework')}
                  />
                )}
              />
            </FieldGroup>

            {/* ─── CHECKBOX & RADIO ─── */}
            <SectionTitle>{t('forms.demo.section.checkbox')}</SectionTitle>

            <form.AppField
              name='interests'
              mode='array'
              children={(field) => (
                <field.CheckboxGroupField
                  label={t('forms.demo.field.interests')}
                  required
                  description={t('forms.demo.description.selectAll')}
                  options={interestOptions}
                  className='grid grid-cols-2 gap-3 md:grid-cols-3'
                />
              )}
            />
            {formValues.interests.length > 0 && (
              <div className='flex flex-wrap gap-2'>
                {formValues.interests.map((v) => (
                  <Badge key={v} variant='secondary'>
                    {interestOptions.find((o) => o.value === v)?.label || v}
                  </Badge>
                ))}
              </div>
            )}

            <form.AppField
              name='gender'
              children={(field) => (
                <field.RadioGroupField
                  label={t('forms.demo.field.gender')}
                  required
                  options={genderOptions}
                />
              )}
            />

            {/* ─── TOGGLE & SWITCH ─── */}
            <SectionTitle>{t('forms.demo.section.toggle')}</SectionTitle>

            <form.AppField
              name='newsletter'
              children={(field) => (
                <field.SwitchField
                  label={t('forms.demo.field.newsletter')}
                  description={t('forms.demo.description.newsletter')}
                />
              )}
            />

            <form.AppField
              name='formatting'
              mode='array'
              children={(field) => (
                <field.ToggleGroupField
                  label={t('forms.demo.field.formatting')}
                  description={t('forms.demo.description.formatting')}
                >
                  <ToggleGroupItem value='bold' aria-label={t('forms.demo.format.bold')}>
                    <Icons.bold className='h-4 w-4' />
                  </ToggleGroupItem>
                  <ToggleGroupItem value='italic' aria-label={t('forms.demo.format.italic')}>
                    <Icons.italic className='h-4 w-4' />
                  </ToggleGroupItem>
                  <ToggleGroupItem value='underline' aria-label={t('forms.demo.format.underline')}>
                    <Icons.underline className='h-4 w-4' />
                  </ToggleGroupItem>
                </field.ToggleGroupField>
              )}
            />

            <form.AppField
              name='terms'
              children={(field) => (
                <field.CheckboxField label={t('forms.demo.field.terms')} required />
              )}
            />

            {/* ─── SLIDER ─── */}
            <SectionTitle>{t('forms.demo.section.slider')}</SectionTitle>

            <form.AppField
              name='rating'
              children={(field) => (
                <field.SliderField
                  label={t('forms.demo.field.rating')}
                  description={t('forms.demo.description.rating')}
                  min={0}
                  max={10}
                  step={0.5}
                />
              )}
            />

            {/* ─── DATE & TIME ─── */}
            <SectionTitle>{t('forms.demo.section.dateTime')}</SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='birthDate'
                children={(field) => (
                  <field.DatePickerField
                    label={t('forms.demo.field.birthDate')}
                    disabledDates={(date) => date > new Date()}
                  />
                )}
              />

              <form.AppField
                name='eventTime'
                children={(field) => (
                  <field.TextField label={t('forms.demo.field.eventTime')} type='time' />
                )}
              />
            </FieldGroup>

            <form.AppField
              name='dateRange'
              children={(field) => <field.DateRangeField label={t('forms.demo.field.dateRange')} />}
            />

            {/* ─── SPECIAL INPUTS ─── */}
            <SectionTitle>{t('forms.demo.section.special')}</SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='otp'
                children={(field) => (
                  <field.OtpField
                    label={t('forms.demo.field.otp')}
                    required
                    description={t('forms.demo.description.otp')}
                  />
                )}
              />

              <form.AppField
                name='favoriteColor'
                children={(field) => (
                  <field.ColorField
                    label={t('forms.demo.field.favoriteColor')}
                    description={t('forms.demo.description.color')}
                  />
                )}
              />
            </FieldGroup>

            <form.AppField
              name='tags'
              mode='array'
              children={(field) => (
                <field.TagsField
                  label={t('forms.demo.field.tags')}
                  required
                  description={t('forms.demo.description.tags')}
                />
              )}
            />

            {/* ─── FILE UPLOAD ─── */}
            <SectionTitle>{t('forms.demo.section.file')}</SectionTitle>

            <form.AppField
              name='avatar'
              children={(field) => (
                <field.FileUploadField
                  label={t('forms.demo.field.avatar')}
                  description={t('forms.demo.description.avatar')}
                  maxSize={5000000}
                  maxFiles={1}
                />
              )}
            />

            {/* ─── SUBMIT ─── */}
            <Separator />
            <div className='flex gap-4 pt-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => form.reset()}
                className='flex-1'
              >
                {t('forms.action.reset')}
              </Button>
              <form.AppForm>
                <form.SubmitButton className='flex-1'>
                  {t('forms.demo.action.submit')}
                </form.SubmitButton>
              </form.AppForm>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Form Data Preview - sticky sidebar */}
      <div className='xl:sticky xl:top-16 xl:self-start'>
        <Card>
          <CardHeader>
            <CardTitle>{t('forms.demo.preview')}</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className='bg-muted max-h-[calc(100vh-8rem)] overflow-auto rounded-lg p-4 text-xs'>
              {JSON.stringify(formValues, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
