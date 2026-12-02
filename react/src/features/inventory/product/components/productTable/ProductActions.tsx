'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch } from '@core/store/hooks';
import { openProductDelete, openProductEdit } from '@core/store/slices/productSlice';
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
import type { Product } from '@services/api/product/productTypes';
import { useAccess } from '@core/access/AccessProvider';

export function CellAction({ data }: { data: Product }) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { can } = useAccess();
  const canUpdate = can('product_create_edit.update');
  const canDelete = can('products.delete');

  if (!can('products.fields.list_actions.view') || (!canUpdate && !canDelete)) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' className='shadow-xs' />}>
        <span className='sr-only'>{t('product.action.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          {canUpdate ? (
            <DropdownMenuItem onClick={() => dispatch(openProductEdit(data.id))}>
              <Icons.edit className='mr-2 size-4' />
              {t('customer.actions.edit')}
            </DropdownMenuItem>
          ) : null}
          {canDelete ? (
            <DropdownMenuItem
              variant='destructive'
              onClick={() => dispatch(openProductDelete(data.id))}
            >
              <Icons.trash className='mr-2 size-4' />
              {t('customer.actions.delete')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
