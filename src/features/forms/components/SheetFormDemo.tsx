'use client';

import { useState } from 'react';
import { useAppForm } from '@shared/lib/form';
import * as z from 'zod';
import { toast } from 'sonner';
import { Button } from '@shared/components/ui/Button';
import { FieldGroup } from '@shared/components/ui/Field';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@shared/components/ui/Sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@shared/components/ui/Dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import { Icons } from '@shared/components/Icons';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

function createSheetFormSchema(t: (key: TranslationKey) => string) {
  return z.object({
    name: z.string().min(2, t('product.validation.name')),
    category: z.string().min(1, t('product.validation.category')),
    price: z
      .number({ error: t('product.validation.price') })
      .min(0.01, t('product.validation.price')),
    description: z.string().min(10, t('product.validation.description'))
  });
}

function createDialogFormSchema(t: (key: TranslationKey) => string) {
  return z.object({
    rating: z.number().min(0).max(10),
    feedback: z.string().min(5, t('forms.validation.feedback'))
  });
}

// ---------------------------------------------------------------------------
// Sheet Form
// ---------------------------------------------------------------------------

function SheetFormSection() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const sheetFormSchema = createSheetFormSchema(t);
  const categoryOptions = [
    { value: 'beauty', label: t('product.category.beautyProducts') },
    { value: 'electronics', label: t('product.category.electronics') },
    { value: 'home', label: t('forms.category.homeGarden') },
    { value: 'sports', label: t('forms.category.sportsOutdoors') }
  ];

  const form = useAppForm({
    defaultValues: {
      name: '',
      category: '',
      price: undefined as number | undefined,
      description: ''
    },
    validators: {
      onSubmit: sheetFormSchema
    },
    onSubmit: ({ value }) => {
      toast.success(t('product.created'), {
        description: t('forms.product.createdDescription', { name: value.name })
      });
      setOpen(false);
      form.reset();
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('forms.sheet.title')}</CardTitle>
        <CardDescription>{t('forms.sheet.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button />}>
            <Icons.add className='mr-2 h-4 w-4' />
            {t('product.action.add')}
          </SheetTrigger>
          <SheetContent className='flex flex-col'>
            <SheetHeader>
              <SheetTitle>{t('product.form.createTitle')}</SheetTitle>
              <SheetDescription>{t('forms.product.createDescription')}</SheetDescription>
            </SheetHeader>

            <form
              id='sheet-form-id'
              className='space-y-4 p-4 md:p-4'
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
            >
              <FieldGroup>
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
                      step='0.01'
                      placeholder='0.00'
                    />
                  )}
                />

                <form.AppField
                  name='description'
                  children={(field) => (
                    <field.TextareaField
                      label={t('product.field.description')}
                      required
                      placeholder={t('product.placeholder.description')}
                      maxLength={500}
                      rows={4}
                    />
                  )}
                />
              </FieldGroup>
            </form>

            <SheetFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type='submit' form='sheet-form-id'>
                {t('forms.product.create')}
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Dialog Form
// ---------------------------------------------------------------------------

function DialogFormSection() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const dialogFormSchema = createDialogFormSchema(t);

  const form = useAppForm({
    defaultValues: {
      rating: 5,
      feedback: ''
    },
    validators: {
      onSubmit: dialogFormSchema
    },
    onSubmit: ({ value }) => {
      toast.success(t('forms.feedback.success'), {
        description: t('forms.feedback.successDescription', { rating: value.rating })
      });
      setOpen(false);
      form.reset();
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('forms.dialog.title')}</CardTitle>
        <CardDescription>{t('forms.dialog.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant='outline' />}>
            <Icons.send className='mr-2 h-4 w-4' />
            {t('forms.feedback.send')}
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('forms.feedback.quickTitle')}</DialogTitle>
              <DialogDescription>{t('forms.feedback.quickDescription')}</DialogDescription>
            </DialogHeader>

            <form
              id='dialog-form-id'
              className='space-y-4 py-2'
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
            >
              <FieldGroup>
                <form.AppField
                  name='rating'
                  children={(field) => (
                    <field.SliderField
                      label={t('forms.feedback.rating')}
                      description={t('forms.feedback.ratingDescription')}
                      min={0}
                      max={10}
                      step={1}
                    />
                  )}
                />

                <form.AppField
                  name='feedback'
                  children={(field) => (
                    <field.TextareaField
                      label={t('forms.feedback.field')}
                      required
                      placeholder={t('forms.feedback.placeholder')}
                      maxLength={300}
                      rows={3}
                    />
                  )}
                />
              </FieldGroup>
            </form>

            <DialogFooter>
              <Button type='button' variant='outline' onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type='submit' form='dialog-form-id'>
                {t('forms.feedback.submit')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Toast Demo
// ---------------------------------------------------------------------------

function ToastDemoSection() {
  const { t } = useI18n();

  return (
    <Card className='md:col-span-2'>
      <CardHeader>
        <CardTitle>{t('forms.toast.title')}</CardTitle>
        <CardDescription>{t('forms.toast.description')}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-wrap gap-2'>
        <Button variant='outline' onClick={() => toast(t('forms.toast.defaultMessage'))}>
          {t('forms.toast.defaultLabel')}
        </Button>
        <Button variant='outline' onClick={() => toast.success(t('forms.toast.successMessage'))}>
          <Icons.circleCheck className='mr-2 h-4 w-4' />
          {t('forms.toast.successLabel')}
        </Button>
        <Button variant='outline' onClick={() => toast.error(t('forms.toast.errorMessage'))}>
          <Icons.circleX className='mr-2 h-4 w-4' />
          {t('forms.toast.errorLabel')}
        </Button>
        <Button variant='outline' onClick={() => toast.warning(t('forms.toast.warningMessage'))}>
          <Icons.warning className='mr-2 h-4 w-4' />
          {t('forms.toast.warningLabel')}
        </Button>
        <Button variant='outline' onClick={() => toast.info(t('forms.toast.infoMessage'))}>
          <Icons.info className='mr-2 h-4 w-4' />
          {t('forms.toast.infoLabel')}
        </Button>
        <Button
          variant='outline'
          onClick={() =>
            toast.promise(new Promise((resolve) => setTimeout(resolve, 2000)), {
              loading: t('forms.toast.loading'),
              success: t('forms.toast.loaded'),
              error: t('forms.toast.loadFailed')
            })
          }
        >
          <Icons.spinner className='mr-2 h-4 w-4' />
          {t('forms.toast.promiseLabel')}
        </Button>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main Demo
// ---------------------------------------------------------------------------

export default function SheetFormDemo() {
  return (
    <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
      <SheetFormSection />
      <DialogFormSection />
      <ToastDemoSection />
    </div>
  );
}
