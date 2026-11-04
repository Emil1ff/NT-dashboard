'use client';

import * as React from 'react';
import { revalidateLogic, useStore } from '@tanstack/react-form';
import { toast } from 'sonner';
import * as z from 'zod';
import { Icons } from '@shared/components/Icons';
import { FieldDescription, FieldGroup } from '@shared/components/ui/Field';
import { Progress } from '@shared/components/ui/Progress';
import { motion, AnimatePresence } from 'motion/react';
import { useAppForm } from '@shared/lib/form';
import { useFormStepper } from '@shared/hooks/useStepper';
import { Button } from '@shared/components/ui/Button';
import { Separator } from '@shared/components/ui/Separator';
import { useI18n } from '@core/i18n/I18nProvider';
import { localeTags, type TranslationKey } from '@core/i18n/i18n';

// --- Schema ---

function createProductFormSchema(t: (key: TranslationKey) => string) {
  return z.object({
    name: z.string().min(2, t('product.validation.name')),
    category: z.string().min(1, t('product.validation.category')),
    price: z
      .number({ error: t('product.validation.price') })
      .min(0.01, t('product.validation.price')),
    description: z.string().min(10, t('product.validation.description'))
  });
}

// --- Review summary (reads form values) ---

function ReviewSummary({
  values,
  locale,
  t
}: {
  values: {
    name: string;
    category: string;
    price?: number;
    description: string;
  };
  locale: string;
  t: (key: TranslationKey) => string;
}) {
  const categoryLabels: Record<string, string> = {
    beauty: t('product.category.beautyProducts'),
    electronics: t('product.category.electronics'),
    home: t('forms.category.homeGarden'),
    sports: t('forms.category.sportsOutdoors')
  };

  return (
    <div className='space-y-3'>
      <Separator />
      <div className='grid gap-3'>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            {t('product.field.name')}
          </p>
          <p className='text-sm'>{values.name || '—'}</p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            {t('product.field.category')}
          </p>
          <p className='text-sm'>{categoryLabels[values.category] ?? '—'}</p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            {t('product.field.price')}
          </p>
          <p className='text-sm'>
            {values.price != null
              ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(
                  values.price
                )
              : '—'}
          </p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            {t('product.field.description')}
          </p>
          <p className='text-sm'>{values.description || '—'}</p>
        </div>
      </div>
    </div>
  );
}

// --- Main Form ---

type ProductFormValues = {
  name: string;
  category: string;
  price: number | undefined;
  description: string;
};

export default function MultiStepProductForm() {
  const { locale, t } = useI18n();
  const productFormSchema = createProductFormSchema(t);
  const stepSchemas = [
    productFormSchema.pick({ name: true, category: true, price: true }),
    productFormSchema.pick({ description: true }),
    z.object({})
  ];
  const categoryOptions = [
    { value: 'beauty', label: t('product.category.beautyProducts') },
    { value: 'electronics', label: t('product.category.electronics') },
    { value: 'home', label: t('forms.category.homeGarden') },
    { value: 'sports', label: t('forms.category.sportsOutdoors') }
  ];

  const {
    currentValidator,
    step,
    currentStep,
    isFirstStep,
    handleCancelOrBack,
    handleNextStepOrSubmit
  } = useFormStepper(stepSchemas, { fullSchema: productFormSchema });

  const form = useAppForm({
    defaultValues: {
      name: '',
      category: '',
      price: undefined,
      description: ''
    } as ProductFormValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: currentValidator as typeof productFormSchema,
      onDynamicAsyncDebounceMs: 500
    },
    onSubmit: () => {
      toast.success(t('product.created'));
    }
  });

  const isDefault = useStore(form.store, (state) => state.isDefaultValue);
  const formValues = useStore(form.store, (state) => state.values);

  const handleNext = async () => {
    await handleNextStepOrSubmit(form);
  };

  const totalSteps = 3;

  return (
    /* Every submit (Enter key, the review step's submit button) routes
       through the stepper gate — calling form.handleSubmit directly on a
       non-final step would validate only that step's schema and submit. */
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void handleNext();
      }}
      noValidate
      className='mx-auto flex w-full flex-col gap-2 p-0'
    >
      <div className='flex flex-col gap-2 pt-3'>
        <div className='flex flex-col items-center justify-start gap-1'>
          <span className='text-muted-foreground text-sm'>
            {t('forms.stepProgress', { current: currentStep, total: totalSteps })}
          </span>
          <Progress value={(currentStep / totalSteps) * 100} />
        </div>

        <AnimatePresence mode='popLayout'>
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
            transition={{ duration: 0.4, type: 'spring' }}
            className='flex flex-col gap-2'
          >
            {currentStep === 1 && (
              <FieldGroup className='space-y-4'>
                <h3 className='text-lg font-semibold'>{t('forms.step.basicTitle')}</h3>
                <FieldDescription>{t('forms.step.basicDescription')}</FieldDescription>

                <form.AppField
                  name='name'
                  children={(field) => (
                    <field.TextField
                      label={t('product.field.name')}
                      required
                      placeholder={t('product.placeholder.name')}
                    />
                  )}
                />

                <form.AppField
                  name='category'
                  children={(field) => (
                    <field.SelectField
                      label={t('product.field.category')}
                      required
                      options={categoryOptions}
                      placeholder={t('product.placeholder.category')}
                    />
                  )}
                />

                <form.AppField
                  name='price'
                  children={(field) => (
                    <field.TextField
                      label={t('product.field.price')}
                      required
                      type='number'
                      min={0}
                      step={0.01}
                      placeholder={t('product.placeholder.price')}
                    />
                  )}
                />
              </FieldGroup>
            )}

            {currentStep === 2 && (
              <FieldGroup className='space-y-4'>
                <h3 className='text-lg font-semibold'>{t('forms.step.detailsTitle')}</h3>
                <FieldDescription>{t('forms.step.detailsDescription')}</FieldDescription>

                <form.AppField
                  name='description'
                  children={(field) => (
                    <field.TextareaField
                      label={t('product.field.description')}
                      required
                      placeholder={t('product.placeholder.description')}
                      maxLength={500}
                      rows={5}
                    />
                  )}
                />
              </FieldGroup>
            )}

            {currentStep === 3 && (
              <div className='space-y-4'>
                <h3 className='text-lg font-semibold'>{t('forms.step.reviewTitle')}</h3>
                <FieldDescription>{t('forms.step.reviewDescription')}</FieldDescription>
                <ReviewSummary values={formValues} locale={localeTags[locale]} t={t} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className='flex w-full items-center justify-between gap-3 pt-3'>
          <Button
            size='sm'
            variant='ghost'
            type='button'
            disabled={isFirstStep}
            onClick={() => handleCancelOrBack({ onBack: () => {} })}
          >
            <Icons.chevronLeft /> {t('forms.action.previous')}
          </Button>
          <div className='flex w-full items-center justify-end gap-3 pt-3'>
            {!isDefault && (
              <Button
                type='button'
                onClick={() => form.reset()}
                className='rounded-lg'
                variant='outline'
                size='sm'
              >
                {t('forms.action.reset')}
              </Button>
            )}
            {step.isCompleted ? (
              <Button type='submit'>{t('forms.action.submit')}</Button>
            ) : (
              <Button size='sm' variant='ghost' type='button' onClick={() => void handleNext()}>
                {t('forms.action.next')} <Icons.chevronRight />
              </Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
