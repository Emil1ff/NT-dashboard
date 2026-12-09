'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import {
  closeUserDelete,
  deleteUser,
  openEditUser,
  openUserDelete,
  selectDeleteUserId,
  selectUserDeleteStatus,
  selectUsers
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
import { UserDetailDialog } from './UserDetailDialog';
import { useAccess } from '@core/access/AccessProvider';

interface CellActionProps {
  data: User;
}

export function CellAction({ data }: CellActionProps) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const currentUserId = useAppSelector(selectCurrentUser)?.id;
  const canView = can('user_detail.view') && (data.abilities?.view ?? data.abilities === undefined);
  const canUpdate = can('user_create_edit.update') && (data.abilities?.update ?? data.abilities === undefined);
  const canDelete = can('users.delete') && String(data.id) !== String(currentUserId) &&
    (data.abilities?.delete ?? data.abilities === undefined);
  const showActions = can('users.fields.list_actions.view') && (canView || canUpdate || canDelete);
  const [detailOpen, setDetailOpen] = useState(false);
  return (
    <>
      {detailOpen && <UserDetailDialog user={data} onClose={() => setDetailOpen(false)} />}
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

export function UserDeleteDialog() {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const deleteUserId = useAppSelector(selectDeleteUserId);
  const users = useAppSelector(selectUsers);
  const isDeleting = useAppSelector(selectUserDeleteStatus) === 'loading';
  const user = users.find((item) => item.id === deleteUserId);

  if (!user || !can('users.fields.list_actions.view') || !can('users.delete') ||
    (user.abilities && !user.abilities.delete)) return null;

  const name = [user.first_name, user.last_name].filter(Boolean).join(' ');

  async function handleDelete(id: number) {
    try {
      await dispatch(deleteUser(id)).unwrap();
      toast.success(t('user.deleted'));
    } catch {
      toast.error(t('user.deleteError'));
    }
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !isDeleting) dispatch(closeUserDelete());
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('user.delete.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('user.delete.description', { name })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{t('customer.cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={isDeleting}
            onClick={(event) => {
              event.preventDefault();
              void handleDelete(user.id);
            }}
          >
            {isDeleting ? t('user.deleting') : t('customer.actions.delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
