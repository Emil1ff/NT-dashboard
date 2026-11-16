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

export function CellAction({ data }: { data: Product }) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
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
          <DropdownMenuItem onClick={() => dispatch(openProductEdit(data.id))}>
            <Icons.edit className='mr-2 size-4' />
            {t('customer.actions.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant='destructive'
            onClick={() => dispatch(openProductDelete(data.id))}
          >
            <Icons.trash className='mr-2 size-4' />
            {t('customer.actions.delete')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
