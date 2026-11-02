'use client';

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
  const isDeleteOpen = deleteProductId === data.id;
  const isDeleting = isDeleteOpen && deleteStatus === 'loading';

  async function handleDelete() {
    try {
      await dispatch(deleteProduct(data.id)).unwrap();
      toast.success('Product deleted successfully');
    } catch {
      toast.error('Failed to delete product');
    }
  }

  return (
    <>
      <AlertModal
        isOpen={isDeleteOpen}
        onClose={() => dispatch(closeProductDelete())}
        onConfirm={handleDelete}
        loading={isDeleting}
      />
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='ghost' className='h-8 w-8 p-0' />}>
          <span className='sr-only'>Open menu</span>
          <Icons.ellipsis className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => router.push(`/dashboard/product/${data.id}`)}>
              <Icons.edit className='mr-2 h-4 w-4' /> Update
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dispatch(openProductDelete(data.id))}>
              <Icons.trash className='mr-2 h-4 w-4' /> Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
