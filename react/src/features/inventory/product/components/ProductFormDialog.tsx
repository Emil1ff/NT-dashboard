'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeProductForm,
  createProduct,
  selectProductFormOpen,
  selectProductFormRecord,
  selectProductSaveStatus,
  updateProduct
} from '@core/store/slices/productSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@shared/components/ui/Field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@shared/components/ui/Select';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import type { Product, ProductMutationPayload } from '@services/api/product/productTypes';
import { getProductCatalog } from '@services/api/productCatalog/productCatalogApi';
import { isPosConfigured } from '@services/api/pos/posClient';
import { posCollection } from '@services/api/pos/posCollection';
import { id, text } from '@services/api/pos/posPayload';
import {
  createProductManagementSchema,
  type ProductManagementFormValues
} from '../schemas/productManagementSchema';

export const productCategoryOptions = [
  'Smartfonlar',
  'Android telefonlar',
  'Büdcə smartfonları',
  'Noutbuklar',
  'Ofis noutbukları',
  'Oyun noutbukları',
  'Qulaqlıqlar',
  'Ağıllı saatlar',
  'Kompüter aksesuarları',
  'Televizorlar'
].map((value) => ({ value, label: value }));

const brandOptions = ['Apple', 'Samsung', 'Xiaomi', 'Lenovo', 'ASUS', 'Sony', 'Logitech'].map(
  (value) => ({ value, label: value })
);
const manufacturerOptions = ['Apple', 'Samsung', 'Xiaomi', 'Lenovo', 'ASUS'].map((value) => ({
  value,
  label: value
}));

function newValues(): ProductManagementFormValues {
  const suffix = String(Date.now()).slice(-4);
  return {
    image: [],
    name: '',
    muk: '',
    sku: isPosConfigured() ? '' : `TECH-${suffix}`,
    barcode: `179386${suffix}`,
    category: '',
    brand: '',
    manufacturer: '',
    model: '',
    salesType: '',
    packageCount: 1,
    stockQuantity: 0,
    measure: '-',
    salePrice: 0,
    purchasePrice: 0,
    alertQuantity: 0,
    vatMode: 'included',
    taxRate: 18,
    notes: '',
    description: '',
    status: 'active',
    availability: 'both',
    installment: false,
    variant: false,
    partial: false
  };
}

function productValues(product: Product): ProductManagementFormValues {
  return {
    image: [],
    name: product.name,
    muk: product.muk,
    sku: product.sku,
    barcode: product.barcode,
    category: product.category,
    brand: product.brand,
    manufacturer: product.manufacturer,
    model: product.model,
    salesType: product.salesType,
    packageCount: product.packageCount,
    stockQuantity: product.stockQuantity,
    measure: product.measure,
    salePrice: product.salePrice,
    purchasePrice: product.purchasePrice,
    alertQuantity: product.alertQuantity,
    vatMode: product.vatIncluded ? 'included' : 'excluded',
    taxRate: product.taxRate,
    notes: product.notes,
    description: product.description,
    status: product.status,
    availability: product.availability,
    installment: product.installment,
    variant: product.variant,
    partial: product.partial
  };
}

export function ProductFormDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectProductFormOpen);
  const product = useAppSelector(selectProductFormRecord);
  const saveStatus = useAppSelector(selectProductSaveStatus);
  const { t } = useI18n();
  const editing = product !== null;
  const [categories, setCategories] = useState(productCategoryOptions);
  const [brands, setBrands] = useState(brandOptions);
  const [manufacturers, setManufacturers] = useState(manufacturerOptions);
  const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
  const [warehouseId, setWarehouseId] = useState(0);
  const form = useAppForm({
    defaultValues: newValues(),
    validators: { onSubmit: createProductManagementSchema(t) },
    onSubmit: async ({ value }) => {
      const { image, ...fields } = value;
      const { vatMode, ...productFields } = fields;
      const payload: ProductMutationPayload = {
        ...productFields,
        warehouseId: warehouseId || undefined,
        vatIncluded: vatMode === 'included',
        price: fields.salePrice,
        imageName: image[0]?.name ?? product?.imageName ?? null
      };
      try {
        if (product) await dispatch(updateProduct({ id: product.id, values: payload })).unwrap();
        else await dispatch(createProduct(payload)).unwrap();
        toast.success(t(editing ? 'product.updated' : 'product.created'));
        form.reset();
      } catch (error) {
        toast.error(typeof error === 'string' ? error : error instanceof Error ? error.message : t(editing ? 'product.updateError' : 'product.createError'));
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    form.reset(product ? productValues(product) : newValues());
  }, [form, open, product]);

  useEffect(() => {
    if (!open || !isPosConfigured()) return;
    let active = true;
    Promise.all([
      getProductCatalog('categories'), getProductCatalog('brands'),
      getProductCatalog('manufacturers'), posCollection('api/v100/admin/warehouses')
    ]).then(([categoryData, brandData, manufacturerData, warehouseData]) => {
      if (!active) return;
      setCategories(categoryData.items.map(({ name }) => ({ value: name, label: name })));
      setBrands(brandData.items.map(({ name }) => ({ value: name, label: name })));
      setManufacturers(manufacturerData.items.map(({ name }) => ({ value: name, label: name })));
      setWarehouses(warehouseData.map((item) => ({ id: id(item.id), name: text(item.name) })));
    }).catch((error: unknown) => { if (active) toast.error(error instanceof Error ? error.message : String(error)); });
    return () => { active = false; };
  }, [open]);

  function close() {
    dispatch(closeProductForm());
    form.reset();
    setWarehouseId(0);
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[54rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-6xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(editing ? 'product.form.editTitle' : 'product.form.createTitle')}
          </DialogTitle>
          <DialogDescription>{t('product.management.form.description')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55'>
          <form
            id='product-management-form'
            className='px-6 py-5'
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            <FieldGroup className='gap-7'>
              <FieldSet>
                <FieldLegend>{t('product.management.section.identity')}</FieldLegend>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
                  <div className='md:col-span-2 xl:col-span-3'>
                    <form.AppField
                      name='name'
                      children={(field) => (
                        <field.TextField label={t('product.field.name')} required />
                      )}
                    />
                  </div>
                  <form.AppField
                    name='muk'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.muk')}
                        disabled={isPosConfigured()}
                        description={t('product.management.help.muk')}
                      />
                    )}
                  />
                  <form.AppField
                    name='sku'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.sku')}
                        disabled
                        description={t('product.management.help.sku')}
                      />
                    )}
                  />
                  <form.AppField
                    name='barcode'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.barcode')}
                        required
                        inputMode='numeric'
                      />
                    )}
                  />
                  <form.AppField
                    name='category'
                    children={(field) => (
                      <field.SelectField
                        label={t('product.field.category')}
                        required
                        options={categories}
                        placeholder={t('product.placeholder.category')}
                      />
                    )}
                  />
                  <form.AppField
                    name='brand'
                    children={(field) => (
                      <field.SelectField
                        label={t('product.management.field.brand')}
                        options={brands}
                        placeholder={t('product.management.placeholder.brand')}
                      />
                    )}
                  />
                  <form.AppField
                    name='manufacturer'
                    children={(field) => (
                      <field.SelectField
                        label={t('product.management.field.manufacturer')}
                        options={manufacturers}
                        placeholder={t('product.management.placeholder.manufacturer')}
                      />
                    )}
                  />
                  <form.AppField
                    name='model'
                    children={(field) => (
                      <field.TextField label={t('product.management.field.model')} />
                    )}
                  />
                  <form.AppField
                    name='salesType'
                    children={(field) => (
                      <field.SelectField
                        label={t('product.management.field.salesType')}
                        options={[
                          { value: 'Pərakəndə', label: t('product.management.option.retail') },
                          { value: 'Topdan', label: t('product.management.option.wholesale') }
                        ]}
                        placeholder={t('product.management.placeholder.salesType')}
                      />
                    )}
                  />
                  <form.Subscribe selector={(state) => state.values.barcode}>
                    {(barcode) => (
                      <div className='flex min-h-20 items-center gap-3 rounded-xl border bg-muted/30 px-4'>
                        <Icons.barcode className='size-10' aria-hidden='true' />
                        <div className='min-w-0'>
                          <p className='text-muted-foreground text-xs'>
                            {t('product.management.barcode.preview')}
                          </p>
                          <p className='truncate font-mono'>{barcode || '—'}</p>
                        </div>
                      </div>
                    )}
                  </form.Subscribe>
                </div>
              </FieldSet>

              <FieldSet>
                <FieldLegend>{t('product.management.section.stockPrice')}</FieldLegend>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4'>
                  <form.AppField
                    name='stockQuantity'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.stockQuantity')}
                        type='number'
                        min={0}
                        disabled={editing && isPosConfigured()}
                      />
                    )}
                  />
                  {isPosConfigured() && !editing ? (
                    <Field>
                      <FieldLabel>{t('sales.warehouse')}</FieldLabel>
                      <Select value={warehouseId ? String(warehouseId) : ''} onValueChange={(value) => setWarehouseId(Number(value))}>
                        <SelectTrigger className='w-full'><SelectValue>{warehouses.find((item) => item.id === warehouseId)?.name ?? t('sales.warehouse')}</SelectValue></SelectTrigger>
                        <SelectContent><SelectGroup>{warehouses.map((item) => <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>)}</SelectGroup></SelectContent>
                      </Select>
                    </Field>
                  ) : null}
                  <form.AppField
                    name='packageCount'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.packageCount')}
                        type='number'
                        min={1}
                      />
                    )}
                  />
                  <form.AppField
                    name='measure'
                    children={(field) => (
                      <field.TextField label={t('product.management.field.measure')} />
                    )}
                  />
                  <form.AppField
                    name='alertQuantity'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.alertQuantity')}
                        type='number'
                        min={0}
                      />
                    )}
                  />
                  <form.AppField
                    name='salePrice'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.salePrice')}
                        type='number'
                        min={0}
                        step={0.01}
                      />
                    )}
                  />
                  <form.AppField
                    name='purchasePrice'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.purchasePrice')}
                        type='number'
                        min={0}
                        step={0.01}
                      />
                    )}
                  />
                  <form.AppField
                    name='taxRate'
                    children={(field) => (
                      <field.TextField
                        label={t('product.management.field.taxRate')}
                        type='number'
                        min={0}
                        step={0.01}
                      />
                    )}
                  />
                  <form.AppField
                    name='vatMode'
                    children={(field) => (
                      <field.RadioGroupField
                        label={t('product.management.field.vat')}
                        options={[
                          { value: 'included', label: t('product.management.option.vatIncluded') },
                          { value: 'excluded', label: t('product.management.option.vatExcluded') }
                        ]}
                      />
                    )}
                  />
                </div>
              </FieldSet>

              <FieldSet>
                <FieldLegend>{t('product.management.section.details')}</FieldLegend>
                <FieldGroup>
                  <form.AppField
                    name='notes'
                    children={(field) => (
                      <field.TextField label={t('product.management.field.notes')} />
                    )}
                  />
                  <form.AppField
                    name='image'
                    children={(field) => (
                      <field.FileUploadField
                        label={t('product.field.image')}
                        description={t('product.management.image.description')}
                        maxFiles={1}
                        maxSize={300 * 1024}
                      />
                    )}
                  />
                  <form.AppField
                    name='description'
                    children={(field) => (
                      <field.TextareaField
                        label={t('product.field.description')}
                        rows={4}
                        maxLength={1200}
                        showCount
                      />
                    )}
                  />
                  <div className='grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4'>
                    <form.AppField
                      name='status'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('customer.field.status')}
                          required
                          options={[
                            { value: 'active', label: t('customer.status.active') },
                            { value: 'inactive', label: t('customer.status.inactive') }
                          ]}
                        />
                      )}
                    />
                    <form.AppField
                      name='availability'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('product.management.field.availability')}
                          required
                          options={[
                            { value: 'customer', label: t('product.management.option.customer') },
                            { value: 'warehouse', label: t('product.management.option.warehouse') },
                            { value: 'both', label: t('product.management.option.both') }
                          ]}
                        />
                      )}
                    />
                    <div className='grid gap-3'>
                      <form.AppField
                        name='installment'
                        children={(field) => (
                          <field.CheckboxField label={t('product.management.field.installment')} />
                        )}
                      />
                      <form.AppField
                        name='variant'
                        children={(field) => (
                          <field.CheckboxField label={t('product.management.field.variant')} />
                        )}
                      />
                      <form.AppField
                        name='partial'
                        children={(field) => (
                          <field.CheckboxField label={t('product.management.field.partial')} />
                        )}
                      />
                    </div>
                  </div>
                </FieldGroup>
              </FieldSet>
            </FieldGroup>
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' size='lg' onClick={close}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton
              form='product-management-form'
              size='lg'
              disabled={saveStatus === 'loading'}
            >
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
