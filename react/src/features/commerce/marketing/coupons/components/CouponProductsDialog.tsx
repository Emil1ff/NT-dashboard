'use client';

import { useEffect, useMemo, useState } from 'react';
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
import type {
  CouponProductDetails,
  CouponRecord
} from '@services/api/marketing/coupons/couponTypes';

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
  const { can } = useAccess();
  const canCreate = can('coupons.products.create');
  const canDelete = can('coupons.products.delete');
  const [details, setDetails] = useState<CouponProductDetails | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void getCouponProducts(coupon.id)
      .then((result) => {
        if (!active) return;
        setDetails(result);
        setSelectedIds(result.assignments.map((item) => item.productId));
      })
      .catch((error: unknown) => {
        if (active) toast.error(errorMessage(error, t('product.loadError')));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [coupon.id, open, t]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (details?.products ?? []).filter(
      (product) => !query || product.name.toLocaleLowerCase().includes(query)
    );
  }, [details?.products, search]);
  const originalIds = new Set(details?.assignments.map((item) => item.productId));
  const added = selectedIds.some((id) => !originalIds.has(id));
  const removed = [...originalIds].some((id) => !selectedIds.includes(id));
  const canSave = (added || removed) && (!added || canCreate) && (!removed || canDelete);

  function toggleProduct(productId: number, checked: boolean) {
    if (checked !== originalIds.has(productId) && !(checked ? canCreate : canDelete)) return;
    setSelectedIds((current) =>
      checked
        ? current.includes(productId)
          ? current
          : [...current, productId]
        : current.filter((id) => id !== productId)
    );
  }

  async function save() {
    if (!canSave || !details) return;
    setSaving(true);
    try {
      const result = await syncCouponProducts(coupon.id, selectedIds);
      setDetails(result);
      setSelectedIds(result.assignments.map((item) => item.productId));
      toast.success(t('marketing.coupon.products.saved'));
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, t('product.updateError')));
      try {
        const result = await getCouponProducts(coupon.id);
        setDetails(result);
        setSelectedIds(result.assignments.map((item) => item.productId));
      } catch {
        // The mutation error already contains the actionable API response.
      }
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
        <div className='border-b px-6 py-4'>
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('product.table.search')}
            disabled={loading}
          />
        </div>
        <ScrollArea className='min-h-0 px-6 py-4'>
          {loading ? (
            <p className='text-muted-foreground py-8 text-center text-sm'>{t('common.loading')}</p>
          ) : filteredProducts.length ? (
            <div className='grid gap-2'>
              {filteredProducts.map((product) => {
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
