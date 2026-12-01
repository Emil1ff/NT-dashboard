'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Input } from '@shared/components/ui/Input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import {
  getProductStockPriceDetails,
  updateProductStockPrice
} from '@services/api/product/productApi';
import type {
  Product,
  ProductStockPriceDetails,
  ProductStockPriceRow
} from '@services/api/product/productTypes';

interface PriceDraft {
  purchasePrice: string;
  salePrice: string;
}

function drafts(details: ProductStockPriceDetails): Record<number, PriceDraft> {
  return Object.fromEntries(
    details.rows.map((row) => [
      row.id,
      {
        purchasePrice: row.purchasePrice === undefined ? '' : String(row.purchasePrice),
        salePrice: row.salePrice === undefined ? '' : String(row.salePrice)
      }
    ])
  );
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function ProductStockPriceButton({ product }: { product: Product }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [details, setDetails] = useState<ProductStockPriceDetails | null>(null);
  const [values, setValues] = useState<Record<number, PriceDraft>>({});

  async function load(): Promise<void> {
    setOpen(true);
    setLoading(true);
    try {
      const result = await getProductStockPriceDetails(product.id);
      setDetails(result);
      setValues(drafts(result));
    } catch (error) {
      toast.error(errorMessage(error, t('product.loadError')));
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  function updateDraft(rowId: number, field: keyof PriceDraft, value: string) {
    setValues((current) => ({
      ...current,
      [rowId]: { ...current[rowId], [field]: value }
    }));
  }

  async function save(row: ProductStockPriceRow): Promise<void> {
    if (!details) return;
    const draft = values[row.id];
    const hasPermissionMap = Object.keys(details.permissions).length > 0;
    const canEditPurchase = hasPermissionMap
      ? details.permissions.price?.update === true
      : details.canEdit;
    const canEditSale = hasPermissionMap
      ? details.permissions.customer_buying_price?.update === true
      : details.canEdit;
    const purchasePrice = draft?.purchasePrice === '' ? undefined : Number(draft?.purchasePrice);
    const salePrice = draft?.salePrice === '' ? undefined : Number(draft?.salePrice);
    const purchaseChanged =
      canEditPurchase && purchasePrice !== undefined && purchasePrice !== row.purchasePrice;
    const saleChanged = canEditSale && salePrice !== undefined && salePrice !== row.salePrice;
    if (!purchaseChanged && !saleChanged) {
      toast.info(t('product.management.stockPrice.info'));
      return;
    }
    if (
      (purchaseChanged && (!Number.isFinite(purchasePrice) || Number(purchasePrice) < 0)) ||
      (saleChanged && (!Number.isFinite(salePrice) || Number(salePrice) < 0))
    ) {
      toast.error(t('marketing.validation.nonNegative'));
      return;
    }
    setSavingId(row.id);
    try {
      const result = await updateProductStockPrice(product.id, {
        warehouseId: row.warehouseId,
        productStockId: row.id,
        ...(purchaseChanged ? { purchasePrice } : {}),
        ...(saleChanged ? { salePrice } : {})
      });
      setDetails(result);
      setValues(drafts(result));
      toast.success(t('management.form.updated'));
    } catch (error) {
      toast.error(errorMessage(error, t('product.updateError')));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <>
      <Button variant='outline' size='sm' onClick={() => void load()}>
        {t('product.management.field.stockPrice')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='sm:max-w-3xl'>
          <DialogHeader>
            <DialogTitle>{t('product.management.field.stockPrice')}</DialogTitle>
            <DialogDescription>{details?.productName ?? product.name}</DialogDescription>
          </DialogHeader>
          {loading ? (
            <p className='text-muted-foreground py-8 text-center text-sm'>Yüklənir…</p>
          ) : details?.rows.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('management.field.warehouse')}</TableHead>
                  <TableHead>{t('product.management.field.stockQuantity')}</TableHead>
                  <TableHead>{t('product.management.field.purchasePrice')}</TableHead>
                  <TableHead>{t('product.management.field.salePrice')}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {details.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.warehouseName}</TableCell>
                    <TableCell className='tabular-nums'>{row.quantity}</TableCell>
                    <TableCell>
                      <Input
                        type='number'
                        min={0}
                        step='0.01'
                        className='w-28'
                        value={values[row.id]?.purchasePrice ?? ''}
                        disabled={
                          !details.canEdit ||
                          row.warehouseId <= 0 ||
                          row.purchasePrice === undefined ||
                          (Object.keys(details.permissions).length > 0 &&
                            details.permissions.price?.update !== true)
                        }
                        onChange={(event) =>
                          updateDraft(row.id, 'purchasePrice', event.target.value)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type='number'
                        min={0}
                        step='0.01'
                        className='w-28'
                        value={values[row.id]?.salePrice ?? ''}
                        disabled={
                          !details.canEdit ||
                          row.warehouseId <= 0 ||
                          row.salePrice === undefined ||
                          (Object.keys(details.permissions).length > 0 &&
                            details.permissions.customer_buying_price?.update !== true)
                        }
                        onChange={(event) => updateDraft(row.id, 'salePrice', event.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      {details.canEdit && row.warehouseId > 0 ? (
                        <Button
                          size='sm'
                          disabled={savingId !== null}
                          onClick={() => void save(row)}
                        >
                          {t('management.action.save')}
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className='text-muted-foreground py-8 text-center text-sm'>
              {t('product.management.stockPrice.info')}
            </p>
          )}
          {details?.isVariant ? (
            <p className='text-muted-foreground text-xs'>
              Variant stokları təhlükəsiz şəkildə yalnız detallarda göstərilir.
            </p>
          ) : null}
          <DialogFooter>
            <Button type='button' variant='outline' onClick={() => setOpen(false)}>
              {t('common.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
