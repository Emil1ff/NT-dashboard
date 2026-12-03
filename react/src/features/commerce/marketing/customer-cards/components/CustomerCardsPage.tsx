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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  assignCustomerCard,
  createCustomerCard,
  deleteCustomerCard,
  getCustomerCard,
  getCustomerCardAssignmentOptions
} from '@services/api/marketing/customer-cards/customerCardApi';
import type {
  CustomerCardAssignInput,
  CustomerCardInput,
  CustomerCardRecord,
  CustomerCardResponse,
  MarketingCustomerOption
} from '@services/api/marketing/customer-cards/customerCardTypes';
import { CustomerCardFormDialog } from './CustomerCardFormDialog';
import { CustomerCardAssignDialog } from './CustomerCardAssignDialog';
import { MarketingCardDetailDialog } from '../../components/MarketingCardDetailDialog';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function CustomerCardsPage({ data }: { data: CustomerCardResponse }) {
  const { locale, t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<CustomerCardRecord | null>(null);
  const [assigning, setAssigning] = useState<CustomerCardRecord | null>(null);
  const [customers, setCustomers] = useState<MarketingCustomerOption[]>([]);
  const [saving, setSaving] = useState(false);

  async function save(values: CustomerCardInput) {
    const response = await createCustomerCard(values);
    setItems(response.items);
    setFormOpen(false);
    toast.success(t('marketing.cards.created'));
  }

  async function openDetails(item: CustomerCardRecord) {
    try {
      setDetail(await getCustomerCard(item.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function openAssign(item: CustomerCardRecord) {
    try {
      setCustomers(await getCustomerCardAssignmentOptions());
      setAssigning(item);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('product.loadError'));
    }
  }

  async function assign(values: CustomerCardAssignInput) {
    if (!assigning) return;
    setSaving(true);
    try {
      const response = await assignCustomerCard(assigning.id, values);
      setItems(response.items);
      setAssigning(null);
      toast.success(t('marketing.cards.assign.success'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: CustomerCardRecord) {
    if (!window.confirm(t('marketing.cards.deleteConfirm', { barcode: item.barcode }))) return;
    try {
      const response = await deleteCustomerCard(item.id);
      setItems(response.items);
      toast.success(t('marketing.cards.deleted'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('marketing.cards.deleteError'));
    }
  }

  return (
    <PageContainer pageTitle={t('marketing.customerCards.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CustomerCardRecord, { onCreate: () => void }>
          ariaLabel={t('marketing.customerCards.title')}
          fillRows
          options={{
            data: items,
            columns: getCustomerCardColumns(t, openDetails, openAssign, remove),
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
      {detail ? (
        <MarketingCardDetailDialog
          open
          onOpenChange={(open) => {
            if (!open) setDetail(null);
          }}
          title={t('marketing.customerCards.title')}
          description={t('marketing.details', { label: detail.barcode })}
          closeLabel={t('common.close')}
          fields={[
            { label: 'ID', value: detail.id },
            { label: t('marketing.cards.field.name'), value: detail.name },
            { label: t('marketing.cards.field.barcode'), value: detail.barcode },
            {
              label: t('marketing.cards.field.currentDebt'),
              value: formatCurrency(locale, detail.currentDebt)
            },
            {
              label: t('marketing.cards.field.bonusMethod'),
              value: t(
                detail.bonusMethod === 2
                  ? 'marketing.cards.assign.tiered'
                  : 'marketing.cards.assign.fixed'
              )
            },
            { label: t('customer.field.phone'), value: detail.phone },
            { label: t('customer.field.email'), value: detail.email },
            { label: t('customer.field.status'), value: detail.status },
            { label: t('marketing.cards.field.note'), value: detail.note }
          ]}
        />
      ) : null}
      {assigning ? (
        <CustomerCardAssignDialog
          open
          card={assigning}
          customers={customers}
          saving={saving}
          onOpenChange={(open) => {
            if (!open) setAssigning(null);
          }}
          onAssign={assign}
        />
      ) : null}
    </PageContainer>
  );
}

function getCustomerCardColumns(
  t: Translate,
  onView: (item: CustomerCardRecord) => void,
  onAssign: (item: CustomerCardRecord) => void,
  onDelete: (item: CustomerCardRecord) => void
): ColumnDef<DataTableFeatures, CustomerCardRecord>[] {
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
      meta: { label: t('marketing.cards.field.bonusMethod') },
      cell: ({ row }) =>
        t(
          row.original.bonusMethod === 2
            ? 'marketing.cards.assign.tiered'
            : 'marketing.cards.assign.fixed'
        )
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
      cell: ({ row }) => (
        <CustomerCardRowActions
          item={row.original}
          onView={onView}
          onAssign={onAssign}
          onDelete={onDelete}
        />
      )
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

function CustomerCardRowActions({
  item,
  onView,
  onAssign,
  onDelete
}: {
  item: CustomerCardRecord;
  onView: (item: CustomerCardRecord) => void;
  onAssign: (item: CustomerCardRecord) => void;
  onDelete: (item: CustomerCardRecord) => void;
}) {
  const { t } = useI18n();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
        <span className='sr-only'>{t('customer.actions.openMenu')}</span>
        <Icons.ellipsis className='size-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuItem onClick={() => onView(item)}>
          <Icons.eye className='mr-2 size-4' />
          {t('customer.actions.view')}
        </DropdownMenuItem>
        {item.abilities.assign ? (
          <DropdownMenuItem onClick={() => onAssign(item)}>
            <Icons.account className='mr-2 size-4' />
            {t('marketing.cards.assign.action')}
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
