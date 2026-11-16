'use client';

import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeSupplierDelete,
  deleteSupplier,
  selectSupplierActionStatus,
  selectSupplierDeleteRecord
} from '@core/store/slices/supplierSlice';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@shared/components/ui/AlertDialog';

export function SupplierDeleteDialog() {
  const dispatch = useAppDispatch();
  const supplier = useAppSelector(selectSupplierDeleteRecord);
  const status = useAppSelector(selectSupplierActionStatus);
  const { t } = useI18n();

  async function confirmDelete() {
    if (!supplier) return;
    try {
      await dispatch(deleteSupplier(supplier.id)).unwrap();
      toast.success(t('supplier.deleted'));
    } catch {
      toast.error(t('supplier.deleteError'));
    }
  }

  return (
    <AlertDialog
      open={supplier !== null}
      onOpenChange={(open) => !open && dispatch(closeSupplierDelete())}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('supplier.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('supplier.delete.description', {
              name: supplier ? `${supplier.firstName} ${supplier.lastName}` : ''
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={status === 'loading'}>
            {t('common.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={status === 'loading'}
            onClick={confirmDelete}
          >
            {t('customer.actions.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
