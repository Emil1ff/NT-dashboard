'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch } from '@core/store/hooks';
import { openSupplierDelete, openSupplierEdit } from '@core/store/slices/supplierSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { Supplier } from '@services/api/supplier/supplierTypes';
import { useAccess } from '@core/access/AccessProvider';

export function SupplierRowActions({ supplier }: { supplier: Supplier }) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const canUpdate = can('supplier_create_edit.update') && can('suppliers.fields.edit_action.view');
  const canDelete = can('suppliers.delete') && can('suppliers.fields.delete_action.view');

  if (!can('suppliers.fields.action.view') || (!canUpdate && !canDelete)) return null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' className='shadow-xs' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('supplier.actions')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          {canUpdate ? (
            <DropdownMenuItem onClick={() => dispatch(openSupplierEdit(supplier.id))}>
              <Icons.edit className='mr-2 size-4' aria-hidden='true' />
              {t('customer.actions.edit')}
            </DropdownMenuItem>
          ) : null}
          {canDelete ? (
            <DropdownMenuItem
              variant='destructive'
              onClick={() => dispatch(openSupplierDelete(supplier.id))}
            >
              <Icons.trash className='mr-2 size-4' aria-hidden='true' />
              {t('customer.actions.delete')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
