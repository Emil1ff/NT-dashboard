'use client';

import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  createProduct,
  selectProductSaveStatus,
  updateProduct
} from '@core/store/slices/productSlice';
import { Button } from '@shared/components/ui/Button';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';
import { FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import { categoryOptions } from '@features/product/constants/productOptions';
import { productSchema, type ProductFormValues } from '@features/product/schemas/productSchema';
import type { Product } from '@services/api/product/productTypes';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function ProductForm({
  initialData,
  pageTitle
}: {
  initialData: Product | null;
  pageTitle: string;
}) {
  const dispatch = useAppDispatch();
  const saveStatus = useAppSelector(selectProductSaveStatus);
  const router = useRouter();
  const isEdit = !!initialData;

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
          toast.success('Product updated');
        } else {
          await dispatch(createProduct(payload)).unwrap();
          toast.success('Product created');
        }
        router.push('/dashboard/product');
      } catch {
        toast.error(`Couldn't ${isEdit ? 'update' : 'create'} product. Try again.`);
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
                  label='Product Image'
                  description='Upload a product image'
                  maxSize={5 * 1024 * 1024}
                  maxFiles={4}
                />
              )}
            />

            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField label='Product Name' required placeholder='Enter product name' />
                )}
              />

              <form.AppField
                name='category'
                children={(field) => (
                  <field.SelectField
                    label='Category'
                    required
                    options={categoryOptions}
                    placeholder='Select category'
                  />
                )}
              />

              <form.AppField
                name='price'
                children={(field) => (
                  <field.TextField
                    label='Price'
                    required
                    type='number'
                    min={0}
                    step={0.01}
                    placeholder='Enter price'
                  />
                )}
              />
            </div>

            <form.AppField
              name='description'
              children={(field) => (
                <field.TextareaField
                  label='Description'
                  required
                  placeholder='Enter product description'
                  maxLength={500}
                  rows={4}
                />
              )}
            />
          </FieldGroup>

          <div className='flex justify-end gap-2'>
            <Button type='button' variant='outline' onClick={() => router.back()}>
              Cancel
            </Button>
            <LoadingButton loading={isPending} type='submit'>
              {isEdit ? 'Update Product' : 'Add Product'}
            </LoadingButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
