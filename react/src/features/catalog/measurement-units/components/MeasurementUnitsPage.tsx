'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { DataTableColumnHeader } from '@shared/components/dataTable/DataTableColumnHeader';
import { DataListTable } from '@shared/components/dataTable/DataListTable';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@shared/components/ui/AlertDialog';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { Field, FieldDescription, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  deleteCatalogUnit,
  getCatalogUnits,
  saveCatalogUnit
} from '@services/api/catalog/catalogApi';
import type {
  CatalogResponse,
  CatalogUnit,
  CatalogUnitKind
} from '@services/api/catalog/catalogTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const unitCopy: Record<
  CatalogUnitKind,
  { title: TranslationKey; singular: TranslationKey; field: TranslationKey }
> = {
  weight: {
    title: 'catalog.units.weight.title',
    singular: 'catalog.units.weight.singular',
    field: 'catalog.units.weight.name'
  },
  measurement: {
    title: 'catalog.units.measurement.title',
    singular: 'catalog.units.measurement.singular',
    field: 'catalog.units.measurement.name'
  }
};

export function MeasurementUnitsPage({ data }: { data: CatalogResponse<CatalogUnit> }) {
  const kind = 'measurement' as const;
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [editing, setEditing] = useState<CatalogUnit | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  async function save(name: string) {
    const response = await saveCatalogUnit(kind, { name }, editing?.id);
    setItems(response.items);
    setFormOpen(false);
    setEditing(null);
    toast.success(t(editing ? 'catalog.updated' : 'catalog.created'));
  }

  async function remove(id: number) {
    const response = await deleteCatalogUnit(kind, id);
    setItems(response.items);
    toast.success(t('catalog.deleted'));
  }

  async function refresh() {
    const response = await getCatalogUnits(kind);
    setItems(response.items);
    toast.success(t('catalog.refreshed'));
  }

  const columns = getUnitColumns(
    t,
    kind,
    (item) => {
      setEditing(item);
      setFormOpen(true);
    },
    remove
  );

  return (
    <PageContainer pageTitle={t(unitCopy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CatalogUnit, Omit<UnitTableActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(unitCopy[kind].title)}
          fillRows
          options={{
            data: items,
            columns,
            mode: 'client',
            shallow: true,
            debounceMs: 300,
            initialState: {
              pagination: { pageIndex: 0, pageSize: 20 },
              columnPinning: { start: [], end: ['actions'] }
            }
          }}
          actionComponent={UnitTableActions}
          actionProps={{
            onCreate: () => {
              setEditing(null);
              setFormOpen(true);
            },
            onRefresh: refresh
          }}
        />
      </div>
      {formOpen ? (
        <UnitFormDialog
          key={`${kind}-${editing?.id ?? 'create'}`}
          kind={kind}
          record={editing}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditing(null);
          }}
          onSave={save}
        />
      ) : null}
    </PageContainer>
  );
}

function getUnitColumns(
  t: Translate,
  kind: CatalogUnitKind,
  onEdit: (item: CatalogUnit) => void,
  onDelete: (id: number) => void
): ColumnDef<DataTableFeatures, CatalogUnit>[] {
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
        <DataTableColumnHeader column={column} label={t(unitCopy[kind].field)} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t(unitCopy[kind].field),
        placeholder: t('catalog.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => <UnitRowActions item={row.original} onEdit={onEdit} onDelete={onDelete} />
    }
  ];
}

function UnitRowActions({
  item,
  onEdit,
  onDelete
}: {
  item: CatalogUnit;
  onEdit: (item: CatalogUnit) => void;
  onDelete: (id: number) => void;
}) {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  return (
    <>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('catalog.delete.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('catalog.delete.description', { name: item.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction variant='destructive' onClick={() => onDelete(item.id)}>
              {t('customer.actions.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger render={<Button variant='outline' size='icon' />}>
          <span className='sr-only'>{t('customer.actions.openMenu')}</span>
          <Icons.ellipsis className='size-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuLabel>{t('product.action.actions')}</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => onEdit(item)}>
            <Icons.edit className='mr-2 size-4' />
            {t('customer.actions.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
            <Icons.trash className='mr-2 size-4' />
            {t('customer.actions.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

interface UnitTableActionsProps {
  table: ReactTable<DataTableFeatures, CatalogUnit, unknown>;
  onCreate: () => void;
  onRefresh: () => void;
}

function UnitTableActions({ onCreate, onRefresh }: UnitTableActionsProps) {
  const { t } = useI18n();
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('warehouse.add')}
      </Button>
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}

function UnitFormDialog({
  kind,
  record,
  open,
  onOpenChange,
  onSave
}: {
  kind: CatalogUnitKind;
  record: CatalogUnit | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(record?.name ?? '');
  const [submitted, setSubmitted] = useState(false);
  const invalid = submitted && !name.trim();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (!name.trim()) return;
    onSave(name.trim());
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(record ? 'catalog.form.editTitle' : 'catalog.form.createTitle', {
              entity: t(unitCopy[kind].singular)
            })}
          </DialogTitle>
          <DialogDescription>{t('catalog.form.description')}</DialogDescription>
        </DialogHeader>
        <form id='catalog-unit-form' className='px-6 py-5' onSubmit={submit}>
          <Field data-invalid={invalid}>
            <FieldLabel htmlFor='catalog-unit-name'>{t(unitCopy[kind].field)} *</FieldLabel>
            <Input
              id='catalog-unit-name'
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'catalog-unit-name-error' : undefined}
            />
            {invalid ? (
              <FieldDescription id='catalog-unit-name-error' className='text-destructive'>
                {t('catalog.validation.nameRequired')}
              </FieldDescription>
            ) : null}
          </Field>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='catalog-unit-form'>
            {t('management.action.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
