'use client';

import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeWarehouseDelete,
  deleteWarehouse,
  selectWarehouseActionStatus,
  selectWarehouseDeleteRecord
} from '@core/store/slices/warehouseSlice';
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

export function WarehouseDeleteDialog() {
  const dispatch = useAppDispatch();
  const warehouse = useAppSelector(selectWarehouseDeleteRecord);
  const status = useAppSelector(selectWarehouseActionStatus);
  const { t } = useI18n();

  async function confirmDelete() {
    if (!warehouse) return;
    try {
      await dispatch(deleteWarehouse(warehouse.id)).unwrap();
      toast.success(t('warehouse.deleted'));
    } catch {
      toast.error(t('warehouse.deleteError'));
    }
  }

  return (
    <AlertDialog
      open={warehouse !== null}
      onOpenChange={(open) => !open && dispatch(closeWarehouseDelete())}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('warehouse.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('warehouse.delete.description', { name: warehouse?.name ?? '' })}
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
