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
import {
  createGiftCard,
  deleteGiftCard,
  getGiftCard,
  getGiftCardIssueCustomers,
  issueGiftCard
} from '@services/api/marketing/gift-cards/giftCardApi';
import type {
  GiftCardCustomerOption,
  GiftCardInput,
  GiftCardIssueInput,
  GiftCardRecord,
  GiftCardResponse
} from '@services/api/marketing/gift-cards/giftCardTypes';
import { GiftCardFormDialog } from './GiftCardFormDialog';
import { GiftCardIssueDialog } from './GiftCardIssueDialog';
import { MarketingCardDetailDialog } from '../../components/MarketingCardDetailDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function GiftCardsPage({ data }: { data: GiftCardResponse }) {
  const { locale, t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<GiftCardRecord | null>(null);
  const [issuing, setIssuing] = useState<GiftCardRecord | null>(null);
  const [customers, setCustomers] = useState<GiftCardCustomerOption[]>([]);
  const [saving, setSaving] = useState(false);

  async function save(values: GiftCardInput) {
    const response = await createGiftCard(values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  async function openDetails(item: GiftCardRecord) {
    try {
      setDetail(await getGiftCard(item.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function openIssue(item: GiftCardRecord) {
    try {
      setCustomers(await getGiftCardIssueCustomers());
      setIssuing(item);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function issue(values: GiftCardIssueInput) {
    if (!issuing) return;
    setSaving(true);
    try {
      const response = await issueGiftCard(issuing.id, values);
      setItems(response.items);
      setIssuing(null);
      toast.success(t('marketing.cards.issue.success'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: GiftCardRecord) {
    if (!window.confirm(t('marketing.cards.deleteConfirm', { barcode: item.barcode }))) return;
    try {
      const response = await deleteGiftCard(item.id);
      setItems(response.items);
      toast.success(t('marketing.cards.deleted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('marketing.cards.deleteError'));
    }
  }

  return (
    <PageContainer pageTitle={t('marketing.giftCards.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<GiftCardRecord, { onCreate: () => void }>
          ariaLabel={t('marketing.giftCards.title')}
          fillRows
          options={{
            data: items,
            columns: getGiftCardColumns(t, openDetails, openIssue, remove),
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
      {detail ? (
        <MarketingCardDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setDetail(null);
          }}
          title={t('marketing.giftCards.title')}
          description={t('marketing.details', { label: detail.barcode })}
          closeLabel={t('common.close')}
          fields={[
            { label: 'ID', value: detail.id },
            { label: t('marketing.cards.field.barcode'), value: detail.barcode },
            {
              label: t('marketing.cards.field.initialAmount'),
              value: formatCurrency(locale, detail.initialAmount)
            },
            {
              label: t('marketing.cards.field.currentDebt'),
              value: formatCurrency(locale, detail.currentDebt)
            },
            { label: t('marketing.cards.field.name'), value: detail.name },
            { label: t('customer.field.phone'), value: detail.phone },
            { label: t('customer.field.email'), value: detail.email },
            { label: t('customer.field.status'), value: detail.status },
            { label: t('marketing.cards.field.note'), value: detail.note }
          ]}
        />
      ) : null}
      {issuing ? (
        <GiftCardIssueDialog
          open
          card={issuing}
          customers={customers}
          saving={saving}
          onOpenChange={(open) => {
            if (!open) setIssuing(null);
          }}
          onIssue={issue}
        />
      ) : null}
    </PageContainer>
  );
}

function getGiftCardColumns(
  t: Translate,
  onView: (item: GiftCardRecord) => void,
  onIssue: (item: GiftCardRecord) => void,
  onDelete: (item: GiftCardRecord) => void
): ColumnDef<DataTableFeatures, GiftCardRecord>[] {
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
      cell: ({ row }) => (
        <GiftCardRowActions
          item={row.original}
          onView={onView}
          onIssue={onIssue}
          onDelete={onDelete}
        />
      )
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

function GiftCardRowActions({
  item,
  onView,
  onIssue,
  onDelete
}: {
  item: GiftCardRecord;
  onView: (item: GiftCardRecord) => void;
  onIssue: (item: GiftCardRecord) => void;
  onDelete: (item: GiftCardRecord) => void;
}) {
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => onView(item)}>
          <Icons.eye className='mr-2 size-4' />
          {t('customer.actions.view')}
        </DropdownMenuItem>
        {item.abilities.issue ? (
          <DropdownMenuItem onClick={() => onIssue(item)}>
            <Icons.billing className='mr-2 size-4' />
            {t('marketing.cards.issue.action')}
          </DropdownMenuItem>
        ) : null}
        {item.abilities.delete ? (
          <DropdownMenuItem variant='destructive' onClick={() => onDelete(item)}>
            <Icons.trash className='mr-2 size-4' />
            {t('customer.actions.delete')}
          </DropdownMenuItem>
        ) : null}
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
