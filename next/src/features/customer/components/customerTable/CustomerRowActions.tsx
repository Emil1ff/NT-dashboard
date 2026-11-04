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

interface CustomerRowActionsProps {
  customer: Customer;
}

export function CustomerRowActions({ customer }: CustomerRowActionsProps) {
  const dispatch = useAppDispatch();
  const actionStatus = useAppSelector(selectCustomerActionStatus);
  const { t } = useI18n();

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
          <DropdownMenuItem
            className='cursor-pointer'
            onClick={() => dispatch(openCustomerDetail(customer.id))}
          >
            <Icons.eye />
            {t('customer.actions.view')}
          </DropdownMenuItem>
          <DropdownMenuItem
            className='cursor-pointer'
            onClick={() => dispatch(openCustomerEditDialog(customer.id))}
          >
            <Icons.edit />
            {t('customer.actions.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem
            className='cursor-pointer'
            disabled={actionStatus === 'loading'}
            onClick={toggleVerification}
          >
            {customer.verified ? <Icons.userOff /> : <Icons.userCheck />}
            {customer.verified ? t('customer.actions.unverify') : t('customer.actions.verify')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
