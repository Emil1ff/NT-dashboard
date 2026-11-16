'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { formatCurrency, type TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import { createCustomerCard } from '@services/api/marketing/customer-cards/customerCardApi';
import type {
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse
} from '@services/api/marketing/customer-cards/customerCardTypes';
import { CustomerCardFormDialog } from './CustomerCardFormDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function CustomerCardsPage({ data }: { data: CustomerCardResponse }) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);

  async function save(values: CustomerCardInput) {
    const response = await createCustomerCard(values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  return (
    <PageContainer pageTitle={t('marketing.customerCards.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CustomerCardRecord, { onCreate: () => void }>
          ariaLabel={t('marketing.customerCards.title')}
          fillRows
          options={{
            data: items,
            columns: getCustomerCardColumns(t),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={CustomerCardActions}
          actionProps={{ onCreate: () => setFormOpen(true) }}
        />
      </div>
      {formOpen ? (
        <CustomerCardFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={save} />
      ) : null}
    </PageContainer>
  );
}

function getCustomerCardColumns(t: Translate): ColumnDef<DataTableFeatures, CustomerCardRecord>[] {
  return [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.name')} />
      ),
      meta: { label: t('marketing.cards.field.name') },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'barcode',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.barcode')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('marketing.cards.field.barcode'),
        placeholder: t('marketing.cards.search'),
        variant: 'text',
        icon: Icons.barcode
      },
      cell: ({ cell }) => <span className='font-mono text-xs'>{cell.getValue<string>()}</span>
    },
    {
      accessorKey: 'currentDebt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.currentDebt')} />
      ),
      meta: { label: t('marketing.cards.field.currentDebt') },
      cell: ({ cell }) => <CustomerCardCurrency value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'bonusMethod',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.bonusMethod')} />
      ),
      meta: { label: t('marketing.cards.field.bonusMethod') }
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <CustomerCardStatusBadge status={row.original.status} />
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <CustomerCardRowActions label={row.original.barcode} />
    }
  ];
}

function CustomerCardCurrency({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='tabular-nums'>{formatCurrency(locale, value)}</span>;
}

function CustomerCardStatusBadge({ status }: { status: CustomerCardRecord['status'] }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'customer.status.active' : 'customer.status.inactive')}
    </Badge>
  );
}

function CustomerCardRowActions({ label }: { label: string }) {
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => toast.info(t('marketing.details', { label }))}>
          <Icons.eye className='mr-2 size-4' />
          {t('customer.actions.view')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CustomerCardActions({ onCreate }: { onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('marketing.customerCards.add')}
      </Button>
    </DataTableActionGroup>
  );
}
