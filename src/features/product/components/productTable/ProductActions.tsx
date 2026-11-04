'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeProductDelete,
  deleteProduct,
  openProductDelete,
  selectDeleteProductId,
  selectProductDeleteStatus
} from '@core/store/slices/productSlice';
import type { Product } from '@services/api/product/productTypes';
import { Icons } from '@shared/components/Icons';
import { AlertModal } from '@shared/components/modal/AlertModal';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface CellActionProps {
  data: Product;
}

export function CellAction({ data }: CellActionProps) {
  const dispatch = useAppDispatch();
  const deleteProductId = useAppSelector(selectDeleteProductId);
  const deleteStatus = useAppSelector(selectProductDeleteStatus);
  const router = useRouter();
  const { t } = useI18n();
  const isDeleteOpen = deleteProductId === data.id;
  const isDeleting = isDeleteOpen && deleteStatus === 'loading';

  async function handleDelete(): Promise<void> {
    try {
      await dispatch(deleteProduct(data.id)).unwrap();
      toast.success(t('product.deleted'));
    } catch {
      toast.error(t('product.deleteError'));
    }
  }

  return (
    <>
      <AlertModal
        isOpen={isDeleteOpen}
        onClose={() => dispatch(closeProductDelete())}
        onConfirm={handleDelete}
        loading={isDeleting}
        title={t('product.delete.title')}
        description={t('product.delete.description', { name: data.name })}
        confirmLabel={t('product.action.delete')}
      />
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={
            <Button
              variant='ghost'
              className='h-8 w-8 p-0'
              aria-label={t('product.action.openMenu')}
            />
          }
        >
          <Icons.ellipsis className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => router.push(`/dashboard/product/${data.id}`)}>
              <Icons.edit className='mr-2 h-4 w-4' /> {t('product.action.update')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dispatch(openProductDelete(data.id))}>
              <Icons.trash className='mr-2 h-4 w-4' /> {t('product.action.delete')}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
