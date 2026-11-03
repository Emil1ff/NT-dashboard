'use client';

import { useState } from 'react';
import { UserDetailDialog } from './UserDetailDialog';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeUserDelete,
  closeUserForm,
  deleteUser,
  openEditUser,
  openUserDelete,
  selectDeleteUserId,
  selectSelectedUser,
  selectUserDeleteStatus
} from '@core/store/slices/userSlice';
import type { User } from '@services/api/user/userTypes';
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
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { toast } from 'sonner';
import { UserFormSheet } from '../UserFormSheet';

interface CellActionProps {
  data: User;
}

export function CellAction({ data }: CellActionProps) {
  const dispatch = useAppDispatch();
  const [detailOpen, setDetailOpen] = useState(false);
  const deleteUserId = useAppSelector(selectDeleteUserId);
  const selectedUser = useAppSelector(selectSelectedUser);
  const deleteStatus = useAppSelector(selectUserDeleteStatus);
  const isDeleteOpen = deleteUserId === data.id;
  const isEditOpen = selectedUser?.id === data.id;
  const isDeleting = isDeleteOpen && deleteStatus === 'loading';

  async function handleDelete() {
    try {
      await dispatch(deleteUser(data.id)).unwrap();
      toast.success('İstifadəçi silindi');
    } catch {
      toast.error('İstifadəçi silinmədi');
    }
  }

  return (
    <>
      {detailOpen && <UserDetailDialog user={data} onClose={() => setDetailOpen(false)} />}
      <AlertDialog
        open={isDeleteOpen}
        onOpenChange={(open) => {
          if (!open) dispatch(closeUserDelete());
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>İstifadəçini sil?</AlertDialogTitle>
            <AlertDialogDescription>
              {data.first_name} {data.last_name} istifadəçisini silmək istədiyinizə əminsiniz? Bu
              əməliyyatı geri qaytarmaq mümkün deyil.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Ləğv et</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {isDeleting ? 'Silinir...' : 'Sil'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <UserFormSheet
        user={data}
        open={isEditOpen}
        onOpenChange={(open) => {
          if (!open) dispatch(closeUserForm());
        }}
      />
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={<Button variant='outline' size='icon' className='shadow-xs' />}
        >
          <span className='sr-only'>Fəaliyyət menyusu</span>
          <Icons.ellipsis className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            <DropdownMenuLabel>Fəaliyyət</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setDetailOpen(true)}>
              <Icons.eye className='mr-2 h-4 w-4' />
              Göstər
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dispatch(openEditUser(data))}>
              <Icons.edit className='mr-2 h-4 w-4' /> Redaktə et
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dispatch(openUserDelete(data.id))}>
              <Icons.trash className='mr-2 h-4 w-4' /> Sil
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
