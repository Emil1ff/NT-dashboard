'use client';

import { useMemo } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  createProduct,
  selectProductSaveStatus,
  updateProduct
} from '@core/store/slices/productSlice';
import { getProductCategoryOptions } from '@features/inventory/product/constants/productOptions';
import {
  createProductSchema,
  type ProductFormValues
} from '@features/inventory/product/schemas/productSchema';
import { Button } from '@shared/components/ui/Button';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import type { Product } from '@services/api/product/productTypes';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface ProductFormProps {
  initialData: Product | null;
}

export default function ProductForm({ initialData }: ProductFormProps) {
  const dispatch = useAppDispatch();
  const saveStatus = useAppSelector(selectProductSaveStatus);
  const router = useRouter();
  const { t } = useI18n();
  const isEdit = initialData !== null;
  const categoryOptions = useMemo(() => getProductCategoryOptions(t), [t]);
  const productSchema = useMemo(() => createProductSchema(t), [t]);
  const pageTitle = isEdit ? t('product.form.editTitle') : t('product.form.createTitle');

  const form = useAppForm({
    defaultValues: {
      image: undefined,
      name: initialData?.name ?? '',
      category: initialData?.category ?? '',
      price: initialData?.price,
      description: initialData?.description ?? ''
    } as ProductFormValues,
    validators: {
      onSubmit: productSchema
    },
    onSubmit: async ({ value }) => {
      const payload = {
        name: value.name,
        category: value.category,
        price: value.price!,
        description: value.description
      };

      try {
        if (isEdit) {
          await dispatch(updateProduct({ id: initialData.id, values: payload })).unwrap();
          toast.success(t('product.updated'));
        } else {
          await dispatch(createProduct(payload)).unwrap();
          toast.success(t('product.created'));
        }
        router.push('/dashboard/product');
      } catch {
        toast.error(isEdit ? t('product.updateError') : t('product.createError'));
      }
    }
  });

  const isPending = saveStatus === 'loading';

  return (
    <Card className='mx-auto w-full max-w-3xl'>
      <CardHeader>
        <CardTitle className='text-left text-2xl font-bold'>{pageTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className='space-y-8'
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='image'
              children={(field) => (
                <field.FileUploadField
                  label={t('product.field.image')}
                  description={t('product.field.imageDescription')}
                  maxSize={5 * 1024 * 1024}
                  maxFiles={4}
                />
              )}
            />

            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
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
            </div>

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

          <div className='flex justify-end gap-2'>
            <Button type='button' variant='outline' onClick={() => router.back()}>
              {t('common.cancel')}
            </Button>
            <LoadingButton loading={isPending} type='submit'>
              {isEdit ? t('product.action.update') : t('product.action.add')}
            </LoadingButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
