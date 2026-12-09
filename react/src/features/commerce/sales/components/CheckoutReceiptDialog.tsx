import { useEffect, useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { previewSaleReceipt } from '@services/api/sales/salesApi';
import type { HeldSaleDraft, SaleMode } from '@services/api/sales/salesTypes';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';

export function CheckoutReceiptDialog({
  draft,
  storeId,
  mode,
  customerName,
  total,
  onClose
}: {
  draft: HeldSaleDraft;
  storeId: number;
  mode: SaleMode;
  customerName: string;
  total: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [result, setResult] = useState<{ html?: string; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    previewSaleReceipt(draft, storeId, mode, customerName, total, controller.signal).then(
      ({ html }) => {
        if (!controller.signal.aborted) setResult({ html });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({ error: error instanceof Error ? error.message : String(error) });
      }
    );
    return () => controller.abort();
  }, [draft, storeId, mode, customerName, total]);

  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle>{t('sales.receiptPreview')}</DialogTitle>
          <DialogDescription>{t('sales.checkout.receiptTitle')}</DialogDescription>
        </DialogHeader>
        <div className='flex min-h-36 flex-col overflow-auto p-4'>
          {!result && (
            <p role='status' className='text-center text-sm text-muted-foreground'>
              {t('common.loading')}
            </p>
          )}
          {result?.error && (
            <p role='alert' className='text-sm text-destructive'>
              {result.error}
            </p>
          )}
          {result?.html && (
            <iframe
              srcDoc={result.html}
              sandbox=''
              title={t('sales.receiptPreview')}
              className='h-[min(62dvh,36rem)] w-full rounded-lg border bg-white'
            />
          )}
        </div>
        <DialogFooter className='m-0 rounded-none px-5 py-3'>
          <Button variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
