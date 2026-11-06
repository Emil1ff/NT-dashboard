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
import { Button } from '@shared/components/ui/Button';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  createMarketingCard
} from '@services/api/marketing/marketingApi';
import type {
  MarketingCardInput,
  MarketingCardKind,
  MarketingCardRecord,
  MarketingResponse
} from '@services/api/marketing/marketingTypes';
import { MarketingCardFormDialog } from './MarketingCardFormDialog';
import { MarketingRowActions, StatusBadge } from './MarketingCouponPage';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const copy: Record<MarketingCardKind, { title: TranslationKey; add: TranslationKey }> = {
  customer: {
    title: 'marketing.customerCards.title',
    add: 'marketing.customerCards.add'
  },
  gift: { title: 'marketing.giftCards.title', add: 'marketing.giftCards.add' }
};

export function MarketingCardPage({
  kind,
  data
}: {
  kind: MarketingCardKind;
  data: MarketingResponse<MarketingCardRecord>;
}) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);

  async function save(values: MarketingCardInput) {
    const response = await createMarketingCard(kind, values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  return (
    <PageContainer pageTitle={t(copy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<MarketingCardRecord, { label: string; onCreate: () => void }>
          key={kind}
          ariaLabel={t(copy[kind].title)}
          fillRows
          options={{
            data: items,
            columns: getCardColumns(t, kind),
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={CardActions}
          actionProps={{ label: t(copy[kind].add), onCreate: () => setFormOpen(true) }}
        />
      </div>
      {formOpen ? (
        <MarketingCardFormDialog
          kind={kind}
          open={formOpen}
          onOpenChange={setFormOpen}
          onSave={save}
        />
      ) : null}
    </PageContainer>
  );
}

function getCardColumns(
  t: Translate,
  kind: MarketingCardKind
): ColumnDef<DataTableFeatures, MarketingCardRecord>[] {
  const columns: ColumnDef<DataTableFeatures, MarketingCardRecord>[] = [
    {
      accessorKey: 'id',
      header: 'ID',
      enableHiding: false,
      enableSorting: false,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>{row.original.id}</span>
      )
    }
  ];

  if (kind === 'customer') {
    columns.push({
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.name')} />
      ),
      meta: { label: t('marketing.cards.field.name') },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    });
  }

  columns.push({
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
  });

  if (kind === 'gift') {
    columns.push({
      accessorKey: 'initialAmount',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.initialAmount')} />
      ),
      meta: { label: t('marketing.cards.field.initialAmount') },
      cell: ({ cell }) => <CardCurrency value={cell.getValue<number>()} />
    });
  }

  columns.push({
    accessorKey: 'currentDebt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label={t('marketing.cards.field.currentDebt')} />
    ),
    meta: { label: t('marketing.cards.field.currentDebt') },
    cell: ({ cell }) => <CardCurrency value={cell.getValue<number>()} />
  });

  if (kind === 'customer') {
    columns.push({
      accessorKey: 'bonusMethod',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('marketing.cards.field.bonusMethod')} />
      ),
      meta: { label: t('marketing.cards.field.bonusMethod') }
    });
  }

  columns.push(
    {
      accessorKey: 'status',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('customer.field.status')} />
      ),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => <StatusBadge status={row.original.status} />
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <MarketingRowActions label={row.original.barcode} />
    }
  );

  return columns;
}

function CardCurrency({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className='tabular-nums'>{formatCurrency(locale, value)}</span>;
}

function CardActions({ label, onCreate }: { label: string; onCreate: () => void }) {
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {label}
      </Button>
    </DataTableActionGroup>
  );
}
