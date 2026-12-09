'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useDebouncedCallback } from '@shared/hooks/useDebouncedCallback';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { Button } from '@shared/components/ui/Button';
import { Checkbox } from '@shared/components/ui/Checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Input } from '@shared/components/ui/Input';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { getCouponProducts, syncCouponProducts } from '@services/api/marketing/coupons/couponApi';
import type { CouponRecord } from '@services/api/marketing/coupons/couponTypes';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function CouponProductsDialog({
  coupon,
  open,
  onOpenChange
}: {
  coupon: CouponRecord;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const { can, access } = useAccess();
  const canCreate = can('coupons.products.create');
  const canDelete = can('coupons.products.delete');
  const [selection, setSelection] = useState<number[]>();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [descending, setDescending] = useState(false);
  const [saving, setSaving] = useState(false);
  const assignments = useQuery({
    queryKey: ['coupon-assigned-products', access.branch_id, coupon.id],
    queryFn: ({ signal }) =>
      getCouponProducts(coupon.id, { signal, query: { assignments_only: true } }),
    enabled: open,
    staleTime: Infinity
  });
  const catalog = useQuery({
    queryKey: ['coupon-product-choices', access.branch_id, coupon.id, page, search, descending],
    queryFn: ({ signal }) =>
      getCouponProducts(coupon.id, {
        signal,
        page,
        perPage: 20,
        query: {
          include_assignments: false,
          list_sort: JSON.stringify([{ id: 'name', desc: descending }]),
          list_filters: search
            ? JSON.stringify([{ id: 'name', operator: 'iLike', value: search }])
            : undefined
        }
      }),
    enabled: open
  });
  const writeSearch = useDebouncedCallback((value: string) => {
    setSearch(value.trim());
    setPage(1);
  }, 250);
  const original = assignments.data?.assignments.map((item) => item.productId) ?? [];
  const originalIds = new Set(original);
  const selectedIds = selection ?? original;
  const loading = catalog.isPending || assignments.isPending;
  const problem = assignments.error ?? catalog.error;
  const added = selectedIds.some((id) => !originalIds.has(id));
  const removed = [...originalIds].some((id) => !selectedIds.includes(id));
  const canSave = (added || removed) && (!added || canCreate) && (!removed || canDelete);

  function toggleProduct(productId: number, checked: boolean) {
    if (checked !== originalIds.has(productId) && !(checked ? canCreate : canDelete)) return;
    setSelection((current) => {
      const next = current ?? original;
      return checked ? [...new Set([...next, productId])] : next.filter((id) => id !== productId);
    });
  }

  async function save() {
    if (!canSave || !assignments.data) return;
    setSaving(true);
    try {
      await syncCouponProducts(coupon.id, selectedIds);
      void assignments.refetch();
      toast.success(t('marketing.coupon.products.saved'));
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, t('product.updateError')));
      void assignments.refetch();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('marketing.coupon.products.title')}</DialogTitle>
          <DialogDescription>
            {t('marketing.coupon.products.description', { coupon: coupon.title })}
          </DialogDescription>
        </DialogHeader>
        <div className='flex gap-2 border-b px-6 py-4'>
          <Input
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              writeSearch(event.target.value);
            }}
            placeholder={t('product.table.search')}
          />
          <Button
            variant='outline'
            onClick={() => {
              setDescending(!descending);
              setPage(1);
            }}
            aria-label={t(descending ? 'table.asc' : 'table.desc')}
          >
            {descending ? 'Z?A' : 'A?Z'}
          </Button>
        </div>
        <ScrollArea className='min-h-0 px-6 py-4'>
          {loading ? (
            <p className='text-muted-foreground py-8 text-center text-sm'>{t('common.loading')}</p>
          ) : problem ? (
            <p role='alert' className='py-8 text-center text-sm text-destructive'>
              {problem.message}
            </p>
          ) : catalog.data?.products.length ? (
            <div className='grid gap-2'>
              {catalog.data.products.map((product) => {
                const inputId = `coupon-${coupon.id}-product-${product.id}`;
                return (
                  <label
                    key={product.id}
                    htmlFor={inputId}
                    className='flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-muted/50'
                  >
                    <Checkbox
                      id={inputId}
                      checked={selectedIds.includes(product.id)}
                      disabled={
                        saving ||
                        (selectedIds.includes(product.id) === originalIds.has(product.id) &&
                          !(originalIds.has(product.id) ? canDelete : canCreate))
                      }
                      onCheckedChange={(checked) => toggleProduct(product.id, checked)}
                    />
                    <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                      {product.name}
                    </span>
                    <span className='text-muted-foreground text-xs tabular-nums'>
                      #{product.id}
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <p className='text-muted-foreground py-8 text-center text-sm'>
              {t('marketing.coupon.products.empty')}
            </p>
          )}
        </ScrollArea>
        <DialogFooter className='border-t px-6 py-4'>
          <div className='me-auto flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              disabled={loading || page <= 1}
              onClick={() => setPage(page - 1)}
            >
              {t('common.previous')}
            </Button>
            <span className='text-sm tabular-nums'>
              {page} / {catalog.data?.lastPage ?? 1}
            </span>
            <Button
              variant='outline'
              size='sm'
              disabled={loading || page >= (catalog.data?.lastPage ?? 1)}
              onClick={() => setPage(page + 1)}
            >
              {t('common.next')}
            </Button>
          </div>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          {(canCreate || canDelete) && (
            <Button
              type='button'
              disabled={loading || saving || !canSave}
              onClick={() => void save()}
            >
              {t('management.action.save')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
