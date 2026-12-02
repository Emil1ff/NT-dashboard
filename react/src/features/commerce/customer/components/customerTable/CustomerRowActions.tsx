'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  openCustomerDelete,
  openCustomerDetail,
  openCustomerEditDialog,
  selectCustomerActionStatus,
  setCustomerVerified
} from '@core/store/slices/customerSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { Customer } from '@services/api/customer/customerTypes';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';

interface CustomerRowActionsProps {
  customer: Customer;
}

export function CustomerRowActions({ customer }: CustomerRowActionsProps) {
  const dispatch = useAppDispatch();
  const actionStatus = useAppSelector(selectCustomerActionStatus);
  const { t } = useI18n();
  const { can } = useAccess();
  const canView = can('customer_detail.view') && can('customers.fields.show_action.view');
  const canUpdate = can('customer_create_edit.update') && can('customers.fields.edit_action.view');
  const canVerify = can('customers.verify') && can('customers.fields.verify_action.view');
  const canDelete = can('customers.delete') && can('customers.fields.delete_action.view');

  if (
    !can('customers.fields.action.view') ||
    (!canView && !canUpdate && !canVerify && !canDelete)
  ) {
    return null;
  }

  async function toggleVerification(): Promise<void> {
    try {
      await dispatch(
        setCustomerVerified({ id: customer.id, verified: !customer.verified })
      ).unwrap();
      toast.success(
        customer.verified ? t('customer.verification.removed') : t('customer.verification.added')
      );
    } catch {
      toast.error(t('customer.verification.error'));
    }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            className='shadow-xs transition-[transform,background-color,border-color,box-shadow] hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0'
            aria-label={t('customer.actions.openMenu')}
          />
        }
      >
        <Icons.ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-48'>
        <DropdownMenuGroup>
          {canView ? (
            <DropdownMenuItem
              className='cursor-pointer'
              onClick={() => dispatch(openCustomerDetail(customer.id))}
            >
              <Icons.eye />
              {t('customer.actions.view')}
            </DropdownMenuItem>
          ) : null}
          {canUpdate ? (
            <DropdownMenuItem
              className='cursor-pointer'
              onClick={() => dispatch(openCustomerEditDialog(customer.id))}
            >
              <Icons.edit />
              {t('customer.actions.edit')}
            </DropdownMenuItem>
          ) : null}
          {canVerify ? (
            <DropdownMenuItem
              className='cursor-pointer'
              disabled={actionStatus === 'loading'}
              onClick={toggleVerification}
            >
              {customer.verified ? <Icons.userOff /> : <Icons.userCheck />}
              {customer.verified ? t('customer.actions.unverify') : t('customer.actions.verify')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
        {canDelete ? <DropdownMenuSeparator /> : null}
        {canDelete ? (
          <DropdownMenuGroup>
            <DropdownMenuItem
              className='cursor-pointer'
              variant='destructive'
              onClick={() => dispatch(openCustomerDelete(customer.id))}
            >
              <Icons.trash />
              {t('customer.actions.delete')}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
