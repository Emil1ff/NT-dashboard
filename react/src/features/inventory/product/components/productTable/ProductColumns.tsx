'use client';

import type { TranslationKey } from '@core/i18n/i18n';
import { Icons } from '@shared/components/Icons';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { Avatar, AvatarFallback, AvatarImage } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { Checkbox } from '@shared/components/ui/Checkbox';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import type { Product } from '@services/api/product/productTypes';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { CellAction } from './ProductActions';
import { ProductStockPriceButton } from './ProductStockPriceDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getProductColumns(
  t: Translate,
  canSearch: boolean
): ColumnDef<DataTableFeatures, Product>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          aria-label={t('product.management.selection.all')}
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={t('product.management.selection.row')}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        />
      ),
      enableSorting: false,
      enableHiding: false
    },
    {
      accessorKey: 'photo_url',
      enableSorting: false,
      id: 'photo_url',
      header: t('product.field.image'),
      meta: { label: t('product.field.image') },
      cell: ({ row }) => (
        <Avatar className='rounded-lg'>
          <AvatarImage src={row.original.photo_url} alt='' />
          <AvatarFallback className='rounded-lg'>
            <Icons.inventory className='size-5' />
          </AvatarFallback>
        </Avatar>
      )
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.name')} />
      ),
      cell: ({ cell }) => (
        <span className='block min-w-60 font-medium'>{cell.getValue<string>()}</span>
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t('product.field.name'),
        placeholder: t('product.management.search'),
        variant: 'text',
        icon: Icons.search
      }
    },
    {
      id: 'codes',
      accessorFn: (product) => `${product.muk} ${product.sku}`,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.management.field.codes')} />
      ),
      meta: { label: t('product.management.field.codes') },
      cell: ({ row }) => (
        <div className='min-w-44'>
          <p className='font-semibold'>MUK: {row.original.muk}</p>
          <p className='text-muted-foreground text-xs'>SKU: {row.original.sku}</p>
        </div>
      )
    },
    {
      accessorKey: 'stockQuantity',
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          label={t('product.management.field.stockQuantity')}
        />
      ),
      meta: { label: t('product.management.field.stockQuantity') },
      cell: ({ row }) => (
        <span className='min-w-32 tabular-nums'>
          {t('product.management.stockValue', {
            stock: row.original.stockQuantity,
            packages: row.original.packageCount
          })}
        </span>
      )
    },
    {
      accessorKey: 'measure',
      enableSorting: false,
      header: t('product.management.field.measure'),
      meta: { label: t('product.management.field.measure') }
    },
    {
      id: 'printBarcode',
      header: t('product.management.field.printBarcode'),
      meta: { label: t('product.management.field.printBarcode') },
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          variant='outline'
          size='icon'
          aria-label={t('product.management.printBarcode', { name: row.original.name })}
          onClick={() => toast.success(row.original.barcode)}
        >
          <Icons.printer className='size-4' />
        </Button>
      )
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
          {row.original.status === 'active'
            ? t('customer.status.active')
            : t('customer.status.inactive')}
        </Badge>
      ),
      enableColumnFilter: canSearch,
      meta: {
        label: t('customer.field.status'),
        variant: 'select',
        options: [
          { label: t('customer.status.active'), value: 'active', icon: Icons.circleCheck },
          { label: t('customer.status.inactive'), value: 'inactive', icon: Icons.xCircle }
        ]
      }
    },
    {
      accessorKey: 'category',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.category')} />
      ),
      meta: { label: t('product.field.category') },
      cell: ({ cell }) => <span className='min-w-32'>{cell.getValue<string>()}</span>
    },
    {
      id: 'stockPrice',
      header: t('product.management.field.stockPrice'),
      meta: { label: t('product.management.field.stockPrice') },
      cell: ({ row }) => <ProductStockPriceButton product={row.original} />
    },
    {
      accessorKey: 'salePrice',
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.management.field.salePrice')} />
      ),
      meta: { label: t('product.management.field.salePrice') },
      cell: ({ cell }) => (
        <span className='whitespace-nowrap tabular-nums'>
          {Number(cell.getValue()).toFixed(2)} ₼
        </span>
      )
    },
    {
      accessorKey: 'purchasePrice',
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          label={t('product.management.field.purchasePrice')}
        />
      ),
      meta: { label: t('product.management.field.purchasePrice') },
      cell: ({ cell }) => (
        <span className='whitespace-nowrap tabular-nums'>
          {Number(cell.getValue()).toFixed(2)} ₼
        </span>
      )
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
