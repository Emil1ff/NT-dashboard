'use client';

import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { formatCurrency } from '@core/i18n/i18n';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import {
  getSaleSupplierOrders,
  saveSaleSupplierNote,
  type SupplierSaleOrder
} from '@services/api/sales/salesApi';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@shared/components/ui/Table';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Textarea } from '@shared/components/ui/Textarea';
import { useAppForm } from '@shared/lib/form';
import { supplierNoteSchema } from '../schemas/supplierNoteSchema';

export function SaleSupplierOrdersDialog({
  invoiceId,
  invoiceNumber,
  onClose
}: {
  invoiceId: number;
  invoiceNumber: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { access } = useAccess();
  const actor = useAppSelector(selectCurrentUser)?.id;
  const query = useQuery({
    queryKey: ['sale-supplier-orders', actor, access.branch_id, access.permissions, invoiceId],
    queryFn: ({ signal }) => getSaleSupplierOrders(invoiceId, signal),
    retry: false
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('sales.supplierOrders.title')}</DialogTitle>
          <DialogDescription>{t('sales.details', { invoice: invoiceNumber })}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 space-y-4 overflow-y-auto px-6 py-5'>
          {query.isPending ? (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('common.loading')}
            </p>
          ) : query.isError ? (
            <p role='alert' className='text-sm text-destructive'>
              {query.error.message}
            </p>
          ) : query.data.orders.length ? (
            query.data.orders.map((order) => (
              <SupplierOrder key={order.supplier_id} invoiceId={invoiceId} order={order} />
            ))
          ) : (
            <p className='text-sm text-muted-foreground'>{t('sales.supplierOrders.empty')}</p>
          )}
        </div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SupplierOrder({ order, invoiceId }: { order: SupplierSaleOrder; invoiceId: number }) {
  const { t, locale } = useI18n();
  const [note, setNote] = useState(order.note);
  const whatsapp = order.whatsapp_url ? new URL(order.whatsapp_url) : undefined;
  if (whatsapp && note)
    whatsapp.searchParams.set(
      'text',
      `${order.message}

${note}`
    );
  const money = (value: number) => formatCurrency(locale, value);

  async function copyOrder() {
    try {
      await navigator.clipboard.writeText(note ? `${order.message}\n\n${note}` : order.message);
      toast.success(t('sales.supplierOrders.copied'));
    } catch {
      toast.error(t('common.error'));
    }
  }

  return (
    <section className='space-y-3 rounded-lg border p-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='font-semibold'>{order.supplier_name}</h3>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' size='sm' onClick={() => void copyOrder()}>
            {t('sales.supplierOrders.copy')}
          </Button>
          {order.pdf_url && (
            <a
              className='self-center text-sm underline'
              href={order.pdf_url}
              target='_blank'
              rel='noreferrer'
            >
              {t('sales.supplierOrders.download')}
            </a>
          )}
          {whatsapp && (
            <a
              className='self-center text-sm underline'
              href={whatsapp.toString()}
              target='_blank'
              rel='noreferrer'
            >
              {t('sales.supplierOrders.share')}
            </a>
          )}
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('sales.product')}</TableHead>
            <TableHead>{t('sales.quantity')}</TableHead>
            <TableHead className='text-right'>{t('sales.supplierOrders.price')}</TableHead>
            <TableHead className='text-right'>{t('sales.total')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {order.items.map((item, index) => (
            <TableRow key={index}>
              <TableCell>
                {[item.product_name, item.attribute].filter(Boolean).join(' · ')}
              </TableCell>
              <TableCell>
                {item.quantity} {item.unit_label}
              </TableCell>
              <TableCell className='text-right tabular-nums'>
                {money(item.purchase_price)}
              </TableCell>
              <TableCell className='text-right tabular-nums'>{money(item.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <dl className='flex flex-wrap gap-x-6 gap-y-2 border-t pt-3 text-sm'>
        <div>
          <dt className='text-muted-foreground'>{t('sales.total')}</dt>
          <dd>{money(order.total)}</dd>
        </div>
        <div>
          <dt className='text-muted-foreground'>{t('sales.paid')}</dt>
          <dd>{money(order.paid_total)}</dd>
        </div>
        <div>
          <dt className='text-muted-foreground'>{t('sales.debt')}</dt>
          <dd>{money(order.due_total)}</dd>
        </div>
      </dl>
      {note !== undefined && (
        <SupplierNoteForm
          invoiceId={invoiceId}
          supplierId={order.supplier_id}
          note={note}
          onSaved={setNote}
        />
      )}
    </section>
  );
}

function SupplierNoteForm({
  invoiceId,
  supplierId,
  note,
  onSaved
}: {
  invoiceId: number;
  supplierId: number;
  note: string;
  onSaved: (note: string) => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const id = useId();
  const form = useAppForm({
    defaultValues: { note },
    validators: { onSubmit: supplierNoteSchema },
    onSubmit: async ({ value }) => {
      const trimmed = value.note.trim();
      setError('');
      try {
        await saveSaleSupplierNote(invoiceId, supplierId, trimmed);
        onSaved(trimmed);
        toast.success(t('sales.supplierOrders.updated'));
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    }
  });
  return (
    <form
      className='space-y-3 border-t pt-3'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.Field
        name='note'
        children={(field) => (
          <Field>
            <FieldLabel htmlFor={id}>{t('sales.supplierOrders.note')}</FieldLabel>
            <Textarea
              id={id}
              rows={3}
              maxLength={5000}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
          </Field>
        )}
      />
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
      <form.AppForm>
        <form.SubmitButton>{t('management.action.save')}</form.SubmitButton>
      </form.AppForm>
    </form>
  );
}
