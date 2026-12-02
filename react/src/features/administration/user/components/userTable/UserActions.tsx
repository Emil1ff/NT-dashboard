'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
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
import type { User } from '@services/api/user/userTypes';
import { toast } from 'sonner';
import { UserFormSheet } from '../UserFormSheet';
import { UserDetailDialog } from './UserDetailDialog';
import { useAccess } from '@core/access/AccessProvider';

interface CellActionProps {
  data: User;
}

export function CellAction({ data }: CellActionProps) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const canView = can('user_detail.view');
  const canUpdate = can('user_create_edit.update');
  const canDelete = can('users.delete');
  const showActions =
    can('users.fields.list_actions.view') && (canView || canUpdate || canDelete);
  const [detailOpen, setDetailOpen] = useState(false);
  const deleteUserId = useAppSelector(selectDeleteUserId);
  const selectedUser = useAppSelector(selectSelectedUser);
  const deleteStatus = useAppSelector(selectUserDeleteStatus);
  const isDeleteOpen = deleteUserId === data.id;
  const isEditOpen = selectedUser?.id === data.id;
  const isDeleting = isDeleteOpen && deleteStatus === 'loading';
  const fullName = `${data.first_name} ${data.last_name}`.trim();

  async function handleDelete() {
    try {
      await dispatch(deleteUser(data.id)).unwrap();
      toast.success(t('user.deleted'));
    } catch {
      toast.error(t('user.deleteError'));
    }
  }

  return (
    <>
      {detailOpen && <UserDetailDialog user={data} onClose={() => setDetailOpen(false)} />}
      {canDelete ? (
        <AlertDialog
          open={isDeleteOpen}
          onOpenChange={(open) => {
            if (!open) dispatch(closeUserDelete());
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('user.delete.title')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('user.delete.description', { name: fullName })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>{t('customer.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                disabled={isDeleting}
                onClick={(event) => {
                  event.preventDefault();
                  void handleDelete();
                }}
              >
                {isDeleting ? t('user.deleting') : t('customer.actions.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
      {canUpdate ? (
        <UserFormSheet
          user={data}
          open={isEditOpen}
          onOpenChange={(open) => {
            if (!open) dispatch(closeUserForm());
          }}
        />
      ) : null}
      {showActions ? (
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            render={<Button variant='outline' size='icon' className='shadow-xs' />}
          >
            <span className='sr-only'>{t('customer.actions.openMenu')}</span>
            <Icons.ellipsis className='h-4 w-4' aria-hidden='true' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('customer.actions.title')}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuGroup>
              {canView ? (
                <DropdownMenuItem onClick={() => setDetailOpen(true)}>
                  <Icons.eye className='mr-2 h-4 w-4' aria-hidden='true' />
                  {t('customer.actions.view')}
                </DropdownMenuItem>
              ) : null}
              {canUpdate ? (
                <DropdownMenuItem onClick={() => dispatch(openEditUser(data))}>
                  <Icons.edit className='mr-2 h-4 w-4' aria-hidden='true' />
                  {t('customer.actions.edit')}
                </DropdownMenuItem>
              ) : null}
              {canDelete ? (
                <DropdownMenuItem onClick={() => dispatch(openUserDelete(data.id))}>
                  <Icons.trash className='mr-2 h-4 w-4' aria-hidden='true' />
                  {t('customer.actions.delete')}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </>
  );
}
