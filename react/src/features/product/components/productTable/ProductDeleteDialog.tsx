'use client';

import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeProductDelete,
  deleteProduct,
  selectDeleteProductId,
  selectProductDeleteStatus,
  selectProducts
} from '@core/store/slices/productSlice';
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

export function ProductDeleteDialog() {
  const dispatch = useAppDispatch();
  const id = useAppSelector(selectDeleteProductId);
  const product = useAppSelector(selectProducts).find((item) => item.id === id);
  const status = useAppSelector(selectProductDeleteStatus);
  const { t } = useI18n();
  async function confirm() {
    if (!product) return;
    try {
      await dispatch(deleteProduct(product.id)).unwrap();
      toast.success(t('product.deleted'));
    } catch {
      toast.error(t('product.deleteError'));
    }
  }
  return (
    <AlertDialog
      open={Boolean(product)}
      onOpenChange={(open) => !open && dispatch(closeProductDelete())}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('product.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('product.delete.description', { name: product?.name ?? '' })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={status === 'loading'}>
            {t('common.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={status === 'loading'}
            onClick={confirm}
          >
            {t('customer.actions.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
