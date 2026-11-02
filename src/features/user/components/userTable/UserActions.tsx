'use client';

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
import { toast } from 'sonner';
import { UserFormSheet } from '../UserFormSheet';

interface CellActionProps {
  data: User;
}

export function CellAction({ data }: CellActionProps) {
  const dispatch = useAppDispatch();
  const deleteUserId = useAppSelector(selectDeleteUserId);
  const selectedUser = useAppSelector(selectSelectedUser);
  const deleteStatus = useAppSelector(selectUserDeleteStatus);
  const isDeleteOpen = deleteUserId === data.id;
  const isEditOpen = selectedUser?.id === data.id;
  const isDeleting = isDeleteOpen && deleteStatus === 'loading';

  async function handleDelete() {
    try {
      await dispatch(deleteUser(data.id)).unwrap();
      toast.success('User deleted successfully');
    } catch {
      toast.error('Failed to delete user');
    }
  }

  return (
    <>
      <AlertModal
        isOpen={isDeleteOpen}
        onClose={() => dispatch(closeUserDelete())}
        onConfirm={handleDelete}
        loading={isDeleting}
      />
      <UserFormSheet
        user={data}
        open={isEditOpen}
        onOpenChange={(open) => {
          if (!open) dispatch(closeUserForm());
        }}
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
            <DropdownMenuItem onClick={() => dispatch(openEditUser(data))}>
              <Icons.edit className='mr-2 h-4 w-4' /> Update
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => dispatch(openUserDelete(data.id))}>
              <Icons.trash className='mr-2 h-4 w-4' /> Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
