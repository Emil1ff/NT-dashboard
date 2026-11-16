'use client';

import { useAppForm } from '@shared/lib/form';
import * as z from 'zod';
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
import { Icons } from '@shared/components/Icons';
import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';

export default function SheetProductForm() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const productSchema = z.object({
    name: z.string().min(2, t('product.validation.name')),
    category: z.string().min(1, t('product.validation.category')),
    price: z
      .number({ error: t('product.validation.price') })
      .min(0.01, t('product.validation.price')),
    description: z.string().min(10, t('product.validation.description'))
  });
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
      onSubmit: productSchema
    },
    onSubmit: () => {
      alert(t('product.created'));
      setOpen(false);
      form.reset();
    }
  });

  return (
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

        <div className='flex-1 overflow-auto'>
          <form
            id='sheet-product-form'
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
                    placeholder={t('product.placeholder.price')}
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
                    showCount
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <Button type='button' variant='outline' onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='sheet-product-form'>
            {t('forms.product.create')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
