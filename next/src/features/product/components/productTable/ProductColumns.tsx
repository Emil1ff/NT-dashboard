'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { getProductCategoryOptions } from '@features/product/constants/productOptions';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Badge } from '@shared/components/ui/Badge';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Product } from '@services/api/product/productTypes';
import type { ColumnDef } from '@tanstack/react-table';
import Image from 'next/image';
import { CellAction } from './ProductActions';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getProductColumns(t: Translate): ColumnDef<DataTableFeatures, Product>[] {
  const categoryOptions = getProductCategoryOptions(t);
  const categoryLabels = new Map(categoryOptions.map(({ value, label }) => [value, label]));

  return [
    {
      accessorKey: 'photo_url',
      header: t('product.field.image'),
      cell: ({ row }) => (
        <div className='relative aspect-square'>
          <Image
            src={row.getValue('photo_url')}
            alt={row.getValue('name')}
            fill
            sizes='80px'
            className='rounded-lg'
          />
        </div>
      )
    },
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.name')} />
      ),
      cell: ({ cell }) => <div>{cell.getValue<Product['name']>()}</div>,
      meta: {
        label: t('product.field.name'),
        placeholder: t('product.table.search'),
        variant: 'text',
        icon: Icons.search
      },
      enableColumnFilter: true
    },
    {
      id: 'category',
      accessorKey: 'category',
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.category')} />
      ),
      cell: ({ cell }) => {
        const category = cell.getValue<Product['category']>();

        return (
          <Badge variant='outline'>
            <Icons.product />
            {categoryLabels.get(category) ?? category}
          </Badge>
        );
      },
      enableColumnFilter: true,
      meta: {
        label: t('product.field.category'),
        variant: 'multiSelect',
        options: categoryOptions
      }
    },
    {
      accessorKey: 'price',
      header: t('product.field.price')
    },
    {
      accessorKey: 'description',
      header: t('product.field.description')
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <CellAction data={row.original} />
    }
  ];
}
