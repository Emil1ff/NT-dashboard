'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeCustomerDelete,
  deleteCustomer,
  selectCustomerActionStatus,
  selectCustomerDelete
} from '@core/store/slices/customerSlice';
import { Icons } from '@shared/components/Icons';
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
import { toast } from 'sonner';

export function CustomerDeleteDialog() {
  const dispatch = useAppDispatch();
  const customer = useAppSelector(selectCustomerDelete);
  const actionStatus = useAppSelector(selectCustomerActionStatus);
  const { t } = useI18n();
  const isDeleting = actionStatus === 'loading';

  async function confirmDelete(): Promise<void> {
    if (!customer) return;
    try {
      await dispatch(deleteCustomer(customer.id)).unwrap();
      toast.success(t('customer.deleted'));
    } catch {
      toast.error(t('customer.deleteError'));
    }
  }

  return (
    <AlertDialog
      open={customer !== null}
      onOpenChange={(open) => !open && dispatch(closeCustomerDelete())}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('customer.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('customer.delete.description', {
              name: customer ? `${customer.firstName} ${customer.lastName}` : ''
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{t('customer.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant='destructive' disabled={isDeleting} onClick={confirmDelete}>
            {isDeleting && <Icons.spinner data-icon='inline-start' className='animate-spin' />}
            {t('customer.actions.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
