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
import { createGiftCard } from '@services/api/marketing/gift-cards/giftCardApi';
import type {
  GiftCardInput,
  GiftCardRecord,
  GiftCardResponse
} from '@services/api/marketing/gift-cards/giftCardTypes';
import { GiftCardFormDialog } from './GiftCardFormDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function GiftCardsPage({ data }: { data: GiftCardResponse }) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);

  async function save(values: GiftCardInput) {
    const response = await createGiftCard(values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  return (
    <PageContainer pageTitle={t('marketing.giftCards.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<GiftCardRecord, { onCreate: () => void }>
          ariaLabel={t('marketing.giftCards.title')}
          fillRows
          options={{
            data: items,
            columns: getGiftCardColumns(t),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={GiftCardActions}
          actionProps={{ onCreate: () => setFormOpen(true) }}
        />
      </div>
      {formOpen ? (
        <GiftCardFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={save} />
      ) : null}
    </PageContainer>
  );
}

function getGiftCardColumns(t: Translate): ColumnDef<DataTableFeatures, GiftCardRecord>[] {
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
      accessorKey: 'initialAmount',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.initialAmount')} />
      ),
      meta: { label: t('marketing.cards.field.initialAmount') },
      cell: ({ cell }) => <GiftCardCurrency value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'currentDebt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.currentDebt')} />
      ),
      meta: { label: t('marketing.cards.field.currentDebt') },
      cell: ({ cell }) => <GiftCardCurrency value={cell.getValue<number>()} />
    },
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <GiftCardStatusBadge status={row.original.status} />
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <GiftCardRowActions label={row.original.barcode} />
    }
  ];
}

function GiftCardCurrency({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='tabular-nums'>{formatCurrency(locale, value)}</span>;
}

function GiftCardStatusBadge({ status }: { status: GiftCardRecord['status'] }) {
  const { t } = useI18n();
  return (
    <Badge variant={status === 'active' ? 'default' : 'secondary'}>
      {t(status === 'active' ? 'customer.status.active' : 'customer.status.inactive')}
    </Badge>
  );
}

function GiftCardRowActions({ label }: { label: string }) {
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

function GiftCardActions({ onCreate }: { onCreate: () => void }) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('marketing.giftCards.add')}
      </Button>
    </DataTableActionGroup>
  );
}
