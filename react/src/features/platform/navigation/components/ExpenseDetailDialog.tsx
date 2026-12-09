import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { formatCurrency } from '@core/i18n/i18n';
import { getExpenseDetail, deleteExpenseFile } from '@services/api/accounting/accountingApi';
import { number, relationName, rows, text } from '@services/api/pos/posPayload';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';

function fileUrl(value: unknown) {
  const url = text(value);
  try {
    const parsed = new URL(url, window.location.origin);
    return url && ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

export function ExpenseDetailDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { can } = useAccess();
  const { selectedBranch } = usePosBranch();
  const [deleting, setDeleting] = useState<number>();
  const detail = useQuery({
    queryKey: ['expense-detail', selectedBranch.id, id],
    queryFn: ({ signal }) => getExpenseDetail(id, signal),
    retry: false
  });
  const record = detail.data;
  const items = rows(record?.items);
  const files = rows(record?.files).filter((file) => Number(file.id) > 0);

  async function remove(fileId: number) {
    if (deleting || !window.confirm(t('liveExpense.deleteFile'))) return;
    setDeleting(fileId);
    try {
      await deleteExpenseFile(fileId);
      await detail.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.error'));
    } finally {
      setDeleting(undefined);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value && deleting === undefined) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-5 py-4 pr-12'>
          <DialogTitle>{text(record?.title, t('navigation.Xərclər'))}</DialogTitle>
          <DialogDescription>{'#' + id}</DialogDescription>
        </DialogHeader>
        <div className='space-y-4 overflow-auto p-5'>
          {detail.isPending && (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('common.loading')}
            </p>
          )}
          {detail.error && (
            <p role='alert' className='text-sm text-destructive'>
              {detail.error.message}
            </p>
          )}
          {record && (
            <>
              <dl className='grid gap-3 sm:grid-cols-2'>
                {[
                  [t('liveExpense.category'), relationName(record.category)],
                  [t('liveExpense.date'), text(record.date)],
                  [
                    t('reportSuite.metric.total'),
                    record.total == null ? '' : formatCurrency(locale, number(record.total))
                  ],
                  [t('liveExpense.notes'), text(record.notes)]
                ].map(
                  ([label, value]) =>
                    value && (
                      <div key={label} className='space-y-1 rounded-lg border p-3'>
                        <dt className='text-xs text-muted-foreground'>{label}</dt>
                        <dd className='text-sm'>{value}</dd>
                      </div>
                    )
                )}
              </dl>
              {items.length > 0 && (
                <ul className='divide-y rounded-lg border'>
                  {items.map((item, index) => (
                    <li key={index} className='flex items-start justify-between gap-3 p-3 text-sm'>
                      <div>
                        <p className='font-medium'>{text(item.name)}</p>
                        {item.quantity != null && (
                          <p className='text-muted-foreground'>
                            {t('liveExpense.quantity')} {text(item.quantity)}
                          </p>
                        )}
                        {item.note != null && (
                          <p className='text-muted-foreground'>{text(item.note)}</p>
                        )}
                      </div>
                      {item.amount != null && (
                        <span className='tabular-nums'>
                          {formatCurrency(locale, number(item.amount))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {files.length > 0 && (
                <ul className='divide-y rounded-lg border'>
                  {files.map((file) => {
                    const url = fileUrl(file.full_path);
                    const name =
                      text(file.original_name) || text(file.file_name) || t('liveExpense.files');
                    return (
                      <li
                        key={Number(file.id)}
                        className='flex items-center justify-between gap-3 p-3 text-sm'
                      >
                        {url ? (
                          <a
                            className='underline underline-offset-4'
                            href={url}
                            target='_blank'
                            rel='noreferrer'
                          >
                            {name}
                          </a>
                        ) : (
                          <span>{name}</span>
                        )}
                        {can('expense_detail.file.delete') && (
                          <Button
                            size='sm'
                            variant='outline'
                            disabled={deleting !== undefined}
                            onClick={() => void remove(Number(file.id))}
                          >
                            {t('customer.actions.delete')}
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
        <DialogFooter className='m-0 rounded-none px-5 py-3'>
          <Button variant='outline' disabled={deleting !== undefined} onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
