'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { ApiRecordDetailDialog } from '@shared/components/ApiRecordDetailDialog';
import {
  DocumentEditorDialog,
  documentEditorFieldLabel
} from '@shared/components/DocumentEditorDialog';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import {
  changeSaleDelivery,
  downloadSaleInvoice,
  getSaleDetail,
  getInvoiceEditor,
  lookupInvoiceEditorCustomers,
  lookupInvoiceEditorProducts,
  updateInvoiceEditor,
  isInvoiceDeliveryStatus
} from '@services/api/sales/salesApi';
import type { InvoiceDeliveryStatus, SaleRecord } from '@services/api/sales/salesTypes';
import { printSaleReceipt } from '../printSaleReceipt';
import { SaleSupplierOrdersDialog } from './SaleSupplierOrdersDialog';
import { InvoicePaymentsDialog } from './InvoicePaymentsDialog';

export function SaleDetailAction({
  item,
  ordered,
  onChanged
}: {
  item: SaleRecord;
  ordered: boolean;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const { can } = useAccess();
  const canViewPayments = can('invoice_detail.payment.view');
  const canViewInvoice = can('invoice_detail.view');
  const canUseSupplierOrders =
    ordered && canViewInvoice && can('invoice_detail.backorder.supplier_order.share');
  const [supplierOrdersOpen, setSupplierOrdersOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [paymentsOpen, setPaymentsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<unknown>(item);
  const [deliveryActions, setDeliveryActions] = useState<InvoiceDeliveryStatus[]>([]);
  const [delivery, setDelivery] = useState<InvoiceDeliveryStatus | ''>('');
  const [saving, setSaving] = useState(false);

  async function showDetail() {
    setOpen(true);
    setLoading(true);
    setError('');
    try {
      const { delivery_actions: actions, ...invoice } = await getSaleDetail(item.id);
      setDetail(invoice);
      setDeliveryActions(Array.isArray(actions) ? actions.filter(isInvoiceDeliveryStatus) : []);
      setDelivery('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  }

  async function print() {
    setSaving(true);
    try {
      await printSaleReceipt(item.id, t('sales.checkout.receiptTitle'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  async function download() {
    setSaving(true);
    try {
      const url = URL.createObjectURL(await downloadSaleInvoice(item.id));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'invoice-' + item.id + '.pdf';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  async function saveDelivery() {
    if (!delivery || saving) return;
    setSaving(true);
    try {
      await changeSaleDelivery(item.id, delivery);
      toast.success(t('sales.delivery.saved'));
      setOpen(false);
      onChanged();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('customer.actions.title')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          {canViewInvoice && (
            <DropdownMenuItem onClick={() => void showDetail()}>
              <Icons.eye />
              {t('customer.actions.view')}
            </DropdownMenuItem>
          )}
          {canUseSupplierOrders && (
            <DropdownMenuItem onClick={() => setSupplierOrdersOpen(true)}>
              <Icons.product />
              {t('sales.supplierOrders.title')}
            </DropdownMenuItem>
          )}
          {can('invoice_detail.print') && (
            <DropdownMenuItem disabled={saving} onClick={() => void print()}>
              <Icons.printer />
              {t('sales.checkout.receiptTitle')}
            </DropdownMenuItem>
          )}
          {can('invoice_detail.download') && (
            <DropdownMenuItem disabled={saving} onClick={() => void download()}>
              <Icons.download />
              {t('sales.downloadInvoice')}
            </DropdownMenuItem>
          )}
          {item.canEdit && (
            <DropdownMenuItem onClick={() => setEditing(true)}>
              {t('documentEditor.edit')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {canUseSupplierOrders && supplierOrdersOpen && (
        <SaleSupplierOrdersDialog
          invoiceId={item.id}
          invoiceNumber={item.invoiceNumber}
          onClose={() => setSupplierOrdersOpen(false)}
        />
      )}
      <ApiRecordDetailDialog
        open={open}
        onOpenChange={(next) => {
          if (!saving) setOpen(next);
        }}
        title={t('sales.details', { invoice: item.invoiceNumber })}
        record={detail}
        loading={loading}
        error={error}
        actions={
          <>
            {deliveryActions.length > 0 && (
              <div className='mr-auto flex flex-wrap items-center gap-2'>
                <select
                  aria-label={t('sales.deliveryStatus')}
                  className='h-9 rounded-md border bg-background px-2 text-sm'
                  disabled={saving}
                  value={delivery}
                  onChange={(event) =>
                    setDelivery(
                      isInvoiceDeliveryStatus(event.target.value) ? event.target.value : ''
                    )
                  }
                >
                  <option value=''>{t('sales.deliveryStatus')}</option>
                  {deliveryActions.map((status) => (
                    <option key={status} value={status}>
                      {t(`sales.delivery.${status}`)}
                    </option>
                  ))}
                </select>
                <Button
                  disabled={!delivery || saving}
                  variant={delivery === 'canceled' ? 'destructive' : 'default'}
                  onClick={() => void saveDelivery()}
                >
                  {t(
                    delivery === 'canceled'
                      ? 'sales.delivery.cancelInvoice'
                      : 'management.action.save'
                  )}
                </Button>
              </div>
            )}
            {canViewPayments && (
              <Button
                variant='outline'
                disabled={saving}
                onClick={() => {
                  setOpen(false);
                  setPaymentsOpen(true);
                }}
              >
                {t('sales.paymentHistory.title')}
              </Button>
            )}
          </>
        }
      />
      {canViewPayments && paymentsOpen && (
        <InvoicePaymentsDialog
          invoice={item}
          onClose={() => setPaymentsOpen(false)}
          onChanged={onChanged}
        />
      )}
      {editing && (
        <DocumentEditorDialog
          type='invoice'
          id={item.id}
          title={t('documentEditor.invoice')}
          description={t('sales.details', { invoice: item.invoiceNumber || item.id })}
          label={(key) => documentEditorFieldLabel(t, key)}
          load={(signal) => getInvoiceEditor(item.id, signal)}
          lookup={(_key, search, signal) => lookupInvoiceEditorCustomers(item.id, search, signal)}
          lookupProducts={(search, page, descending, signal) =>
            lookupInvoiceEditorProducts(item.id, search, page, descending, signal)
          }
          save={(patch) => updateInvoiceEditor(item.id, patch)}
          onClose={() => setEditing(false)}
          onSaved={onChanged}
        />
      )}
    </>
  );
}
