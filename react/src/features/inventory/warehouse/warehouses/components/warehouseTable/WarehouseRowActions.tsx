'use client';

import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch } from '@core/store/hooks';
import { openWarehouseDelete, openWarehouseEdit } from '@core/store/slices/warehouseSlice';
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
import type { Warehouse } from '@services/api/warehouse/warehouseTypes';

export function WarehouseRowActions({ warehouse }: { warehouse: Warehouse }) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' className='shadow-xs' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('warehouse.actions')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => dispatch(openWarehouseEdit(warehouse.id))}>
            <Icons.edit className='mr-2 size-4' aria-hidden='true' />
            {t('customer.actions.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant='destructive'
            onClick={() => dispatch(openWarehouseDelete(warehouse.id))}
          >
            <Icons.trash className='mr-2 size-4' aria-hidden='true' />
            {t('customer.actions.delete')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
