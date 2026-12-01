'use client';

import { useEffect, useState, type ReactNode } from 'react';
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { useAppForm } from '@shared/lib/form';
import { getCatalogAttributes, getCatalogUnits } from '@services/api/catalog/catalogApi';
import { getProduct, getProductCreateInfo } from '@services/api/product/productApi';
import type {
  Product,
  ProductFormAccess,
  ProductMutationPayload
} from '@services/api/product/productTypes';
import { getProductCatalog } from '@services/api/productCatalog/productCatalogApi';
import { isPosConfigured } from '@services/api/pos/posClient';
import { getWarehouseOptions } from '@services/api/warehouse/warehouseApi';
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
const defaultWeightOptions = [{ value: 'kg', label: 'kg' }];
const defaultMeasurementOptions = [{ value: 'ədəd', label: 'ədəd' }];

function PermissionBoundary({
  visible,
  disabled,
  children
}: {
  visible: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  if (!visible) return null;
  return (
    <fieldset className='contents disabled:opacity-60' disabled={disabled}>
      {children}
    </fieldset>
  );
}

function readImage(file: File, errorMessage: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result)), { once: true });
    reader.addEventListener('error', () => reject(new Error(errorMessage)), {
      once: true
    });
    reader.readAsDataURL(file);
  });
}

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
    salesType: 'piece',
    packageCount: 1,
    weight: 0,
    weightUnit: '',
    dimensionLength: 0,
    dimensionWidth: 0,
    dimensionDepth: 0,
    stockQuantity: 0,
    measure: isPosConfigured() ? '' : 'ədəd',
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
    batch: false,
    partial: false
  };
}

function productValues(product: Product, fallback?: Product): ProductManagementFormValues {
  const fallbackPackageCount = fallback?.packageCount ?? 1;
  return {
    image: [],
    name: product.name || fallback?.name || '',
    muk: product.muk,
    sku: product.sku,
    barcode: product.barcode || fallback?.barcode || '',
    category: product.category || fallback?.category || '',
    brand: product.brand,
    manufacturer: product.manufacturer,
    model: product.model,
    salesType:
      product.salesType === 'weight_unit' || product.salesType === 'measurement_unit'
        ? product.salesType
        : 'piece',
    packageCount:
      product.packageCount > 0 ? product.packageCount : Math.max(1, fallbackPackageCount),
    weight: product.weight ?? fallback?.weight ?? 0,
    weightUnit: product.weightUnit || fallback?.weightUnit || '',
    dimensionLength: product.dimensionLength ?? fallback?.dimensionLength ?? 0,
    dimensionWidth: product.dimensionWidth ?? fallback?.dimensionWidth ?? 0,
    dimensionDepth: product.dimensionDepth ?? fallback?.dimensionDepth ?? 0,
    stockQuantity: product.stockQuantity,
    measure: product.measure || fallback?.measure || '',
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
    batch: product.batch ?? false,
    partial: product.partial
  };
}

function permissionSafeValues(
  values: ProductManagementFormValues,
  access: ProductFormAccess
): ProductManagementFormValues {
  const next = { ...values };
  const cannotUpdate = (field: string) => access.fieldPermissions[field]?.update !== true;

  // The shared schema still validates hidden required inputs. productBody filters
  // these placeholders out because their fields are not updateable.
  if (cannotUpdate('name') && !next.name) next.name = 'Restricted product';
  if (cannotUpdate('barcode') && !next.barcode) next.barcode = '000000';
  if (cannotUpdate('category_id') && !next.category) next.category = 'Restricted';
  if (cannotUpdate('measurement_unit_id') && !next.measure) next.measure = 'restricted';

  return next;
}

export function ProductFormDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectProductFormOpen);
  const listProduct = useAppSelector(selectProductFormRecord);
  const saveStatus = useAppSelector(selectProductSaveStatus);
  const { t } = useI18n();
  const editing = listProduct !== null;
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [createFormAccess, setCreateFormAccess] = useState<ProductFormAccess | null>(null);
  const [categories, setCategories] = useState(productCategoryOptions);
  const [brands, setBrands] = useState(brandOptions);
  const [manufacturers, setManufacturers] = useState(manufacturerOptions);
  const [weightUnits, setWeightUnits] = useState(defaultWeightOptions);
  const [measurements, setMeasurements] = useState(defaultMeasurementOptions);
  const [attributes, setAttributes] = useState<Array<{ id: number; name: string }>>([]);
  const [attributeIds, setAttributeIds] = useState<number[]>([]);
  const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
  const [warehouseId, setWarehouseId] = useState(0);
  const permissionMode = isPosConfigured();
  const formAccess = editing ? detailProduct?.formAccess : (createFormAccess ?? undefined);
  const fieldVisible = (field: string, lookup?: string) => {
    if (!permissionMode) return true;
    if (!formAccess) return false;
    if (lookup && formAccess.lookupPermissions[lookup] !== true) return false;
    const permission = formAccess.fieldPermissions[field];
    return permission?.view === true || permission?.update === true;
  };
  const fieldDisabled = (field: string) =>
    permissionMode && formAccess?.fieldPermissions[field]?.update !== true;
  const form = useAppForm({
    defaultValues: newValues(),
    validators: { onSubmit: createProductManagementSchema(t) },
    onSubmit: async ({ value }) => {
      try {
        if (isPosConfigured() && !listProduct && value.variant && attributeIds.length === 0)
          throw new Error(t('product.management.validation.attributes'));
        if (
          isPosConfigured() &&
          listProduct &&
          value.variant &&
          formAccess?.fieldPermissions.attribute_data?.update === true &&
          attributeIds.length === 0
        )
          throw new Error(t('product.management.validation.attributes'));
        if (
          isPosConfigured() &&
          value.salesType === 'weight_unit' &&
          formAccess?.fieldPermissions.weight_unit_id?.update === true &&
          !value.weightUnit
        )
          throw new Error(t('product.management.validation.weightUnit'));
        if (
          isPosConfigured() &&
          value.salesType === 'measurement_unit' &&
          formAccess?.fieldPermissions.measurement_unit_id?.update === true &&
          !value.measure
        )
          throw new Error(t('product.management.validation.measurementUnit'));
        const { image, ...fields } = value;
        const { vatMode, ...productFields } = fields;
        const imageDataUrl = image[0] ? await readImage(image[0], t('upload.failed')) : undefined;
        const originalAttributeIds = detailProduct?.attributeIds ?? [];
        const attributesUnchanged =
          originalAttributeIds.length === attributeIds.length &&
          originalAttributeIds.every((attributeId) => attributeIds.includes(attributeId));
        const payload: ProductMutationPayload = {
          ...productFields,
          warehouseId: warehouseId || undefined,
          vatIncluded: vatMode === 'included',
          price: fields.salePrice,
          imageName: image[0]?.name ?? detailProduct?.imageName ?? listProduct?.imageName ?? null,
          imageDataUrl,
          attributeData:
            value.variant && attributeIds.length > 0
              ? [
                  {
                    attributes: attributeIds,
                    ...(attributesUnchanged && detailProduct?.attributeItemIds.length
                      ? { attributeItems: detailProduct.attributeItemIds }
                      : {})
                  }
                ]
              : [],
          formAccess: isPosConfigured() ? formAccess : undefined
        };
        if (isPosConfigured() && formAccess?.canSubmit !== true)
          throw new Error(t(editing ? 'product.updateError' : 'product.createError'));
        if (listProduct) {
          if (isPosConfigured()) {
            if (!detailProduct || detailProduct.id !== listProduct.id)
              throw new Error(t('product.loadError'));
            if (detailProduct.formAccess?.canSubmit !== true)
              throw new Error(t('product.updateError'));
          }
          await dispatch(updateProduct({ id: listProduct.id, values: payload })).unwrap();
        } else await dispatch(createProduct(payload)).unwrap();
        toast.success(t(editing ? 'product.updated' : 'product.created'));
        setDetailProduct(null);
        form.reset();
      } catch (error) {
        toast.error(
          typeof error === 'string'
            ? error
            : error instanceof Error
              ? error.message
              : t(editing ? 'product.updateError' : 'product.createError')
        );
      }
    }
  });

  useEffect(() => {
    if (!open) return;
    if (!listProduct) {
      form.reset(newValues());
      return;
    }
    if (!isPosConfigured()) form.reset(productValues(listProduct));
  }, [form, listProduct, open]);

  useEffect(() => {
    if (!open || listProduct || !isPosConfigured()) return;
    const controller = new AbortController();
    const warehouseRequest = getWarehouseOptions().catch((error: unknown) => {
      if (!controller.signal.aborted)
        toast.error(error instanceof Error ? error.message : String(error));
      return [];
    });
    void Promise.all([getProductCreateInfo(), warehouseRequest])
      .then(([info, warehouseData]) => {
        if (controller.signal.aborted) return;
        setCreateFormAccess(info.formAccess);
        setCategories(info.categories.map(({ name }) => ({ value: name, label: name })));
        setBrands(info.brands.map(({ name }) => ({ value: name, label: name })));
        setManufacturers(info.manufacturers.map(({ name }) => ({ value: name, label: name })));
        setWeightUnits(info.weights.map(({ name }) => ({ value: name, label: name })));
        setAttributes(info.attributes);
        const measurementOptions = info.measurements.map(({ name }) => ({
          value: name,
          label: name
        }));
        setMeasurements(measurementOptions);
        setWarehouses(warehouseData);
        const values = permissionSafeValues(newValues(), info.formAccess);
        setAttributeIds([]);
        if (info.barcode) values.barcode = info.barcode;
        if (
          info.formAccess.fieldPermissions.measurement_unit_id?.update === true &&
          measurementOptions[0]
        )
          values.measure = measurementOptions[0].value;
        form.reset(values);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          toast.error(error instanceof Error ? error.message : t('product.createError'));
      });
    return () => controller.abort();
  }, [form, listProduct, open, t]);

  useEffect(() => {
    if (!open || !listProduct || !isPosConfigured()) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setDetailProduct(null);
      setAttributeIds([]);
      form.reset(newValues());
    });
    void getProduct(listProduct.id)
      .then((response) => {
        if (!active) return;
        if (!response.success || !response.product) throw new Error(response.message);
        setDetailProduct(response.product);
        setAttributeIds(response.product.attributeIds);
        form.reset(
          response.product.formAccess
            ? permissionSafeValues(
                productValues(response.product, listProduct),
                response.product.formAccess
              )
            : productValues(response.product, listProduct)
        );
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : t('product.loadError'));
      });
    return () => {
      active = false;
    };
  }, [form, listProduct, open, t]);

  useEffect(() => {
    if (!open || !isPosConfigured() || !editing) return;
    if (detailProduct?.id !== listProduct?.id) return;
    let active = true;
    const lookups = detailProduct?.formAccess?.lookupPermissions;
    const lookupAllowed = (lookup: string) => !editing || lookups?.[lookup] === true;
    Promise.all([
      lookupAllowed('product_categories') ? getProductCatalog('categories') : Promise.resolve(null),
      lookupAllowed('brands') ? getProductCatalog('brands') : Promise.resolve(null),
      lookupAllowed('manufacturers') ? getProductCatalog('manufacturers') : Promise.resolve(null),
      lookupAllowed('weight_units') ? getCatalogUnits('weight') : Promise.resolve(null),
      lookupAllowed('measurement_units') ? getCatalogUnits('measurement') : Promise.resolve(null),
      lookupAllowed('attributes') ? getCatalogAttributes() : Promise.resolve(null)
    ])
      .then(
        ([
          categoryData,
          brandData,
          manufacturerData,
          weightData,
          measurementData,
          attributeData
        ]) => {
          if (!active) return;
          if (categoryData)
            setCategories(categoryData.items.map(({ name }) => ({ value: name, label: name })));
          if (brandData)
            setBrands(brandData.items.map(({ name }) => ({ value: name, label: name })));
          if (manufacturerData)
            setManufacturers(
              manufacturerData.items.map(({ name }) => ({ value: name, label: name }))
            );
          if (weightData)
            setWeightUnits(weightData.items.map(({ name }) => ({ value: name, label: name })));
          const measurementOptions = (measurementData?.items ?? []).map(({ name }) => ({
            value: name,
            label: name
          }));
          if (measurementData) setMeasurements(measurementOptions);
          if (attributeData)
            setAttributes(attributeData.items.map(({ id, name }) => ({ id, name })));
        }
      )
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
    };
  }, [detailProduct, editing, listProduct, open]);

  useEffect(() => {
    if (open) return;
    const timeout = window.setTimeout(() => {
      setDetailProduct(null);
      setCreateFormAccess(null);
      setAttributeIds([]);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [open]);

  function close() {
    dispatch(closeProductForm());
    setDetailProduct(null);
    setCreateFormAccess(null);
    setAttributeIds([]);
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
                    <PermissionBoundary
                      visible={fieldVisible('name')}
                      disabled={fieldDisabled('name')}
                    >
                      <form.AppField
                        name='name'
                        children={(field) => (
                          <field.TextField label={t('product.field.name')} required />
                        )}
                      />
                    </PermissionBoundary>
                  </div>
                  <PermissionBoundary visible={fieldVisible('muk')} disabled={fieldDisabled('muk')}>
                    <form.AppField
                      name='muk'
                      children={(field) => (
                        <field.TextField
                          label={t('product.management.field.muk')}
                          description={t('product.management.help.muk')}
                        />
                      )}
                    />
                  </PermissionBoundary>
                  <PermissionBoundary visible={fieldVisible('sku')} disabled>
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('barcode')}
                    disabled={fieldDisabled('barcode')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('category_id', 'product_categories')}
                    disabled={fieldDisabled('category_id')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('brand_id', 'brands')}
                    disabled={fieldDisabled('brand_id')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('manufacturer_id', 'manufacturers')}
                    disabled={fieldDisabled('manufacturer_id')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('model')}
                    disabled={fieldDisabled('model')}
                  >
                    <form.AppField
                      name='model'
                      children={(field) => (
                        <field.TextField label={t('product.management.field.model')} />
                      )}
                    />
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('sale_type')}
                    disabled={fieldDisabled('sale_type')}
                  >
                    <form.AppField
                      name='salesType'
                      children={(field) => (
                        <field.SelectField
                          label={t('product.management.field.salesType')}
                          options={[
                            { value: 'piece', label: t('product.management.option.piece') },
                            ...(fieldVisible('weight_unit_id', 'weight_units') &&
                            weightUnits.length > 0
                              ? [
                                  {
                                    value: 'weight_unit' as const,
                                    label: t('product.management.option.weightUnit')
                                  }
                                ]
                              : []),
                            ...(fieldVisible('measurement_unit_id', 'measurement_units') &&
                            measurements.length > 0
                              ? [
                                  {
                                    value: 'measurement_unit' as const,
                                    label: t('product.management.option.measurementUnit')
                                  }
                                ]
                              : [])
                          ]}
                          placeholder={t('product.management.placeholder.salesType')}
                        />
                      )}
                    />
                  </PermissionBoundary>
                  <form.Subscribe selector={(state) => state.values.salesType}>
                    {(salesType) => (
                      <>
                        {salesType === 'weight_unit' ? (
                          <>
                            <PermissionBoundary
                              visible={fieldVisible('weight')}
                              disabled={fieldDisabled('weight')}
                            >
                              <form.AppField
                                name='weight'
                                children={(field) => (
                                  <field.TextField
                                    label={t('product.management.field.weight')}
                                    type='number'
                                    min={0}
                                    step={0.01}
                                  />
                                )}
                              />
                            </PermissionBoundary>
                            <PermissionBoundary
                              visible={fieldVisible('weight_unit_id', 'weight_units')}
                              disabled={fieldDisabled('weight_unit_id')}
                            >
                              <form.AppField
                                name='weightUnit'
                                children={(field) => (
                                  <field.SelectField
                                    label={t('product.management.field.weightUnit')}
                                    options={weightUnits}
                                    placeholder={t('customer.placeholder.select')}
                                  />
                                )}
                              />
                            </PermissionBoundary>
                          </>
                        ) : null}
                        {salesType === 'measurement_unit' ? (
                          <>
                            <PermissionBoundary
                              visible={fieldVisible('dimension_l')}
                              disabled={fieldDisabled('dimension_l')}
                            >
                              <form.AppField
                                name='dimensionLength'
                                children={(field) => (
                                  <field.TextField
                                    label={t('product.management.field.dimensionLength')}
                                    type='number'
                                    min={0}
                                    step={0.01}
                                  />
                                )}
                              />
                            </PermissionBoundary>
                            <PermissionBoundary
                              visible={fieldVisible('dimension_w')}
                              disabled={fieldDisabled('dimension_w')}
                            >
                              <form.AppField
                                name='dimensionWidth'
                                children={(field) => (
                                  <field.TextField
                                    label={t('product.management.field.dimensionWidth')}
                                    type='number'
                                    min={0}
                                    step={0.01}
                                  />
                                )}
                              />
                            </PermissionBoundary>
                            <PermissionBoundary
                              visible={fieldVisible('dimension_d')}
                              disabled={fieldDisabled('dimension_d')}
                            >
                              <form.AppField
                                name='dimensionDepth'
                                children={(field) => (
                                  <field.TextField
                                    label={t('product.management.field.dimensionDepth')}
                                    type='number'
                                    min={0}
                                    step={0.01}
                                  />
                                )}
                              />
                            </PermissionBoundary>
                          </>
                        ) : null}
                      </>
                    )}
                  </form.Subscribe>
                  {fieldVisible('barcode') ? (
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
                  ) : null}
                </div>
              </FieldSet>

              <FieldSet>
                <FieldLegend>{t('product.management.section.stockPrice')}</FieldLegend>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4'>
                  <form.Subscribe selector={(state) => state.values.variant}>
                    {(variant) => (
                      <form.AppField
                        name='stockQuantity'
                        children={(field) => (
                          <field.TextField
                            label={t('product.management.field.stockQuantity')}
                            type='number'
                            min={0}
                            disabled={
                              (editing && isPosConfigured()) || (isPosConfigured() && variant)
                            }
                          />
                        )}
                      />
                    )}
                  </form.Subscribe>
                  {isPosConfigured() && !editing ? (
                    <Field>
                      <FieldLabel>{t('sales.warehouse')}</FieldLabel>
                      <Select
                        value={warehouseId ? String(warehouseId) : ''}
                        onValueChange={(value) => setWarehouseId(Number(value))}
                      >
                        <SelectTrigger className='w-full'>
                          <SelectValue>
                            {warehouses.find((item) => item.id === warehouseId)?.name ??
                              t('sales.warehouse')}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {warehouses.map((item) => (
                              <SelectItem key={item.id} value={String(item.id)}>
                                {item.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  ) : null}
                  <PermissionBoundary
                    visible={fieldVisible('package_count')}
                    disabled={fieldDisabled('package_count')}
                  >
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
                  </PermissionBoundary>
                  <form.Subscribe selector={(state) => state.values.salesType}>
                    {(salesType) =>
                      salesType === 'measurement_unit' ? (
                        <PermissionBoundary
                          visible={fieldVisible('measurement_unit_id', 'measurement_units')}
                          disabled={fieldDisabled('measurement_unit_id')}
                        >
                          <form.AppField
                            name='measure'
                            children={(field) => (
                              <field.SelectField
                                label={t('product.management.field.measure')}
                                required
                                options={measurements}
                                placeholder={t('catalog.units.measurement.singular')}
                              />
                            )}
                          />
                        </PermissionBoundary>
                      ) : null
                    }
                  </form.Subscribe>
                  <PermissionBoundary
                    visible={fieldVisible('stock_alert_quantity')}
                    disabled={fieldDisabled('stock_alert_quantity')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('customer_buying_price')}
                    disabled={fieldDisabled('customer_buying_price')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('price')}
                    disabled={fieldDisabled('price')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('custom_tax')}
                    disabled={fieldDisabled('custom_tax')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('tax_status')}
                    disabled={fieldDisabled('tax_status')}
                  >
                    <form.AppField
                      name='vatMode'
                      children={(field) => (
                        <field.RadioGroupField
                          label={t('product.management.field.vat')}
                          options={[
                            {
                              value: 'included',
                              label: t('product.management.option.vatIncluded')
                            },
                            { value: 'excluded', label: t('product.management.option.vatExcluded') }
                          ]}
                        />
                      )}
                    />
                  </PermissionBoundary>
                </div>
              </FieldSet>

              <FieldSet>
                <FieldLegend>{t('product.management.section.details')}</FieldLegend>
                <FieldGroup>
                  <PermissionBoundary
                    visible={fieldVisible('notes')}
                    disabled={fieldDisabled('notes')}
                  >
                    <form.AppField
                      name='notes'
                      children={(field) => (
                        <field.TextField label={t('product.management.field.notes')} />
                      )}
                    />
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('thumb')}
                    disabled={fieldDisabled('thumb')}
                  >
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
                  </PermissionBoundary>
                  <PermissionBoundary
                    visible={fieldVisible('desc')}
                    disabled={fieldDisabled('desc')}
                  >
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
                  </PermissionBoundary>
                  <div className='grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4'>
                    <PermissionBoundary
                      visible={fieldVisible('status')}
                      disabled={fieldDisabled('status')}
                    >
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
                    </PermissionBoundary>
                    <PermissionBoundary
                      visible={fieldVisible('available_for')}
                      disabled={fieldDisabled('available_for')}
                    >
                      <form.AppField
                        name='availability'
                        children={(field) => (
                          <field.RadioGroupField
                            label={t('product.management.field.availability')}
                            required
                            options={[
                              { value: 'customer', label: t('product.management.option.customer') },
                              {
                                value: 'warehouse',
                                label: t('product.management.option.warehouse')
                              },
                              { value: 'both', label: t('product.management.option.both') }
                            ]}
                          />
                        )}
                      />
                    </PermissionBoundary>
                    <div className='grid gap-3'>
                      {!isPosConfigured() ? (
                        <form.AppField
                          name='installment'
                          children={(field) => (
                            <field.CheckboxField
                              label={t('product.management.field.installment')}
                            />
                          )}
                        />
                      ) : null}
                      <PermissionBoundary
                        visible={fieldVisible('is_variant')}
                        disabled={fieldDisabled('is_variant')}
                      >
                        <form.AppField
                          name='variant'
                          children={(field) => (
                            <field.CheckboxField label={t('product.management.field.variant')} />
                          )}
                        />
                      </PermissionBoundary>
                      <PermissionBoundary
                        visible={fieldVisible('is_batch_product')}
                        disabled={fieldDisabled('is_batch_product')}
                      >
                        <form.AppField
                          name='batch'
                          children={(field) => (
                            <field.CheckboxField
                              label={t('product.management.field.batchProduct')}
                            />
                          )}
                        />
                      </PermissionBoundary>
                      <PermissionBoundary
                        visible={fieldVisible('split_sale')}
                        disabled={fieldDisabled('split_sale')}
                      >
                        <form.AppField
                          name='partial'
                          children={(field) => (
                            <field.CheckboxField label={t('product.management.field.partial')} />
                          )}
                        />
                      </PermissionBoundary>
                    </div>
                  </div>
                  <form.Subscribe selector={(state) => state.values.variant}>
                    {(variant) =>
                      variant && fieldVisible('attribute_data', 'attributes') ? (
                        <PermissionBoundary visible disabled={fieldDisabled('attribute_data')}>
                          <Field>
                            <FieldLabel>{t('product.management.attribute.title')}</FieldLabel>
                            <div className='grid gap-2 rounded-xl border p-3 md:grid-cols-2 xl:grid-cols-3'>
                              {attributes.map((attribute) => (
                                <label
                                  key={attribute.id}
                                  className='flex items-center gap-2 text-sm'
                                >
                                  <input
                                    type='checkbox'
                                    checked={attributeIds.includes(attribute.id)}
                                    disabled={fieldDisabled('attribute_data')}
                                    onChange={(event) =>
                                      setAttributeIds((current) =>
                                        event.target.checked
                                          ? [...new Set([...current, attribute.id])]
                                          : current.filter((id) => id !== attribute.id)
                                      )
                                    }
                                  />
                                  <span>{attribute.name}</span>
                                </label>
                              ))}
                            </div>
                          </Field>
                        </PermissionBoundary>
                      ) : null
                    }
                  </form.Subscribe>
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
              disabled={
                saveStatus === 'loading' ||
                (isPosConfigured() && formAccess?.canSubmit !== true) ||
                (editing && isPosConfigured() && detailProduct?.id !== listProduct?.id)
              }
            >
              {t('management.action.save')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
