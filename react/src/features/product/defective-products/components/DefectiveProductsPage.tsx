'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { DataTableEmptyState } from '@shared/components/dataTable/DataTableEmptyState';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';

const metricKeys = [
  'product.health.metric.products',
  'product.health.metric.defectiveQuantity',
  'product.health.metric.returned',
  'product.health.metric.remaining',
  'product.health.metric.cost',
  'product.health.metric.remainingCost'
] as const;

export function DefectiveProductsPage() {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [warehouse, setWarehouse] = useState('all');
  function filter() {
    toast.success(t('product.health.filtered'));
  }
  function reset() {
    setSearch('');
    setWarehouse('all');
  }
  return (
    <PageContainer pageTitle={t('product.health.defective.title')} scrollMode='page'>
      <div className='space-y-5'>
        <div className='grid gap-4 rounded-xl border bg-card p-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,1fr)_auto_auto] lg:items-end'>
          <Field>
            <FieldLabel htmlFor='defective-search'>{t('product.health.search')}</FieldLabel>
            <Input
              id='defective-search'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('product.health.searchPlaceholder')}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='defective-warehouse'>{t('management.field.warehouse')}</FieldLabel>
            <Select value={warehouse} onValueChange={(value) => setWarehouse(value ?? 'all')}>
              <SelectTrigger id='defective-warehouse' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>{t('product.health.allRecords')}</SelectItem>
                <SelectItem value='central'>Mərkəzi Texnologiya Anbarı</SelectItem>
                <SelectItem value='default'>Default Warehouse</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Button onClick={filter}>{t('product.health.filter')}</Button>
          <Button variant='outline' onClick={reset}>
            {t('product.health.allRecords')}
          </Button>
        </div>
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6'>
          {metricKeys.map((key, index) => (
            <Card
              key={key}
              className='transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-md'
            >
              <CardContent className='p-5'>
                <p className='text-muted-foreground text-sm'>{t(key)}</p>
                <p className='mt-2 text-2xl font-semibold tabular-nums'>
                  {index >= 4 ? '0,00 ₼' : '0'}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
        <DataTableEmptyState
          variant={search || warehouse !== 'all' ? 'no-results' : 'no-data'}
          className='rounded-xl border bg-card'
        />
      </div>
    </PageContainer>
  );
}
