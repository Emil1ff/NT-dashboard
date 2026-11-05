'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { ColumnDef, ReactTable } from '@tanstack/react-table';
import type { TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { Icons } from '@shared/components/Icons';
import {
  DataTableActionGroup,
  DataTableExportButtons
} from '@shared/components/dataTable/DataTableActions';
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
import { Avatar, AvatarFallback } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { RadioGroup, RadioGroupItem } from '@shared/components/ui/RadioGroup';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { Textarea } from '@shared/components/ui/Textarea';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  deleteProductCatalogEntity,
  getProductCatalog,
  saveProductCatalogEntity
} from '@services/api/productCatalog/productCatalogApi';
import type {
  ProductCatalogEntity,
  ProductCatalogInput,
  ProductCatalogKind,
  ProductCatalogResponse
} from '@services/api/productCatalog/productCatalogTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const copy: Record<ProductCatalogKind, { title: TranslationKey; singular: TranslationKey }> = {
  categories: {
    title: 'product.catalog.categories.title',
    singular: 'product.catalog.categories.singular'
  },
  brands: { title: 'product.catalog.brands.title', singular: 'product.catalog.brands.singular' },
  manufacturers: {
    title: 'product.catalog.manufacturers.title',
    singular: 'product.catalog.manufacturers.singular'
  }
};

export function ProductCatalogPage({
  kind,
  data
}: {
  kind: ProductCatalogKind;
  data: ProductCatalogResponse;
}) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [editing, setEditing] = useState<ProductCatalogEntity | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  async function save(values: ProductCatalogInput) {
    const response = await saveProductCatalogEntity(kind, values, editing?.id);
    setItems(response.items);
    setFormOpen(false);
    setEditing(null);
    toast.success(t(editing ? 'product.catalog.updated' : 'product.catalog.created'));
  }

  async function remove(id: number) {
    const response = await deleteProductCatalogEntity(kind, id);
    setItems(response.items);
    toast.success(t('product.catalog.deleted'));
  }

  async function refresh() {
    const response = await getProductCatalog(kind);
    setItems(response.items);
    toast.success(t('product.catalog.refreshed'));
  }

  async function importFile(file: File) {
    const lines = (await file.text())
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter(Boolean);
    for (const line of lines.slice(1)) {
      const [name, description = ''] = line.split(',').map((value) => value.trim());
      if (name)
        await saveProductCatalogEntity(kind, {
          name,
          description,
          parent: '',
          imageName: null,
          status: 'active'
        });
    }
    const response = await getProductCatalog(kind);
    setItems(response.items);
    toast.success(t('product.catalog.imported'));
  }

  const columns = getColumns(
    t,
    kind,
    (item) => {
      setEditing(item);
      setFormOpen(true);
    },
    remove
  );

  return (
    <PageContainer pageTitle={t(copy[kind].title)} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<ProductCatalogEntity, Omit<CatalogActionsProps, 'table'>>
          key={kind}
          ariaLabel={t(copy[kind].title)}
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
          actionComponent={CatalogActions}
          actionProps={{
            kind,
            onCreate: () => {
              setEditing(null);
              setFormOpen(true);
            },
            onRefresh: refresh,
            onImport: importFile
          }}
        />
      </div>
      {formOpen ? (
        <CatalogFormDialog
          key={editing?.id ?? 'create'}
          kind={kind}
          record={editing}
          open={formOpen}
          onOpenChange={setFormOpen}
          onSave={save}
          items={items}
        />
      ) : null}
    </PageContainer>
  );
}

function getColumns(
  t: Translate,
  kind: ProductCatalogKind,
  onEdit: (item: ProductCatalogEntity) => void,
  onDelete: (id: number) => void
): ColumnDef<DataTableFeatures, ProductCatalogEntity>[] {
  const columns: ColumnDef<DataTableFeatures, ProductCatalogEntity>[] = [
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
      id: 'photo_url',
      header: t('product.field.image'),
      meta: { label: t('product.field.image') },
      cell: () => (
        <Avatar className='rounded-lg'>
          <AvatarFallback className='rounded-lg'>
            <Icons.inventory className='size-5' />
          </AvatarFallback>
        </Avatar>
      )
    },
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.catalog.field.name')} />
      ),
      cell: ({ cell }) => <span className='min-w-48 font-medium'>{cell.getValue<string>()}</span>,
      enableColumnFilter: true,
      meta: {
        label: t('product.catalog.field.name'),
        placeholder: t('product.catalog.search'),
        variant: 'text',
        icon: Icons.search
      }
    }
  ];
  if (kind === 'categories')
    columns.push({
      accessorKey: 'parent',
      header: t('product.catalog.field.parent'),
      meta: { label: t('product.catalog.field.parent') },
      cell: ({ cell }) => cell.getValue<string>() || '—'
    });
  columns.push(
    {
      accessorKey: 'description',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label={t('product.field.description')} />
      ),
      meta: { label: t('product.field.description') },
      cell: ({ cell }) => <span className='block min-w-64'>{cell.getValue<string>() || '—'}</span>
    },
    {
      accessorKey: 'status',
      header: t('customer.field.status'),
      meta: { label: t('customer.field.status') },
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'active' ? 'default' : 'secondary'}>
          {row.original.status === 'active'
            ? t('customer.status.active')
            : t('customer.status.inactive')}
        </Badge>
      )
    },
    {
      id: 'actions',
      header: t('product.action.actions'),
      enableHiding: false,
      enableSorting: false,
      cell: ({ row }) => (
        <CatalogRowActions item={row.original} onEdit={onEdit} onDelete={onDelete} />
      )
    }
  );
  return columns;
}

function CatalogRowActions({
  item,
  onEdit,
  onDelete
}: {
  item: ProductCatalogEntity;
  onEdit: (item: ProductCatalogEntity) => void;
  onDelete: (id: number) => void;
}) {
  const { t } = useI18n();
  const [deleteOpen, setDeleteOpen] = useState(false);
  return (
    <>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('product.catalog.delete.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('product.catalog.delete.description', { name: item.name })}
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
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t('warehouse.actions')}</DropdownMenuLabel>
          </DropdownMenuGroup>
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

interface CatalogActionsProps {
  table: ReactTable<DataTableFeatures, ProductCatalogEntity, unknown>;
  kind: ProductCatalogKind;
  onCreate: () => void;
  onRefresh: () => void;
  onImport: (file: File) => void;
}
function CatalogActions({ table, kind, onCreate, onRefresh, onImport }: CatalogActionsProps) {
  const { locale, t } = useI18n();
  const inputId = `catalog-import-${kind}`;
  return (
    <DataTableActionGroup>
      <Button onClick={onCreate}>
        <Icons.add data-icon='inline-start' />
        {t('warehouse.add')}
      </Button>
      <input
        id={inputId}
        hidden
        type='file'
        accept='.csv,text/csv'
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onImport(file);
          event.target.value = '';
        }}
      />
      <Button variant='outline' onClick={() => document.getElementById(inputId)?.click()}>
        <Icons.upload data-icon='inline-start' />
        {t('product.management.action.import')}
      </Button>
      <DataTableExportButtons<ProductCatalogEntity>
        table={table}
        columns={[
          { label: t('product.catalog.field.name'), getValue: (item) => item.name },
          { label: t('product.field.description'), getValue: (item) => item.description },
          { label: t('customer.field.status'), getValue: (item) => item.status }
        ]}
        fileName={`product-${kind}`}
        title={t(copy[kind].title)}
        locale={locale}
        labels={{ csv: 'CSV', excel: 'Excel', pdf: 'PDF', print: t('customer.toolbar.print') }}
        popupBlockedMessage={t('customer.export.popupBlocked')}
        pdfHintMessage={t('customer.export.pdfHint')}
      />
      <Button variant='outline' onClick={onRefresh}>
        <Icons.refresh data-icon='inline-start' />
        {t('customer.toolbar.refresh')}
      </Button>
    </DataTableActionGroup>
  );
}

function CatalogFormDialog({
  kind,
  record,
  open,
  onOpenChange,
  onSave,
  items
}: {
  kind: ProductCatalogKind;
  record: ProductCatalogEntity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: ProductCatalogInput) => void;
  items: ProductCatalogEntity[];
}) {
  const { t } = useI18n();
  const [name, setName] = useState(record?.name ?? '');
  const [parent, setParent] = useState(record?.parent ?? '');
  const [description, setDescription] = useState(record?.description ?? '');
  const [status, setStatus] = useState<'active' | 'inactive'>(record?.status ?? 'active');
  const [imageName, setImageName] = useState<string | null>(record?.imageName ?? null);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), parent, description: description.trim(), status, imageName });
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-3xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(record ? 'product.catalog.form.editTitle' : 'product.catalog.form.title', {
              entity: t(copy[kind].singular)
            })}
          </DialogTitle>
          <DialogDescription>{t('product.catalog.form.description')}</DialogDescription>
        </DialogHeader>
        <form
          id='product-catalog-form'
          className='grid gap-4 px-6 py-5 md:grid-cols-2'
          onSubmit={submit}
        >
          <Field>
            <FieldLabel htmlFor='catalog-name'>{t('product.catalog.field.name')} *</FieldLabel>
            <Input
              id='catalog-name'
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          {kind === 'categories' ? (
            <Field>
              <FieldLabel htmlFor='catalog-parent'>{t('product.catalog.field.parent')}</FieldLabel>
              <Select
                value={parent || 'none'}
                onValueChange={(value) => setParent(value === 'none' ? '' : (value ?? ''))}
              >
                <SelectTrigger id='catalog-parent' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='none'>{t('product.catalog.parent.none')}</SelectItem>
                  {items
                    .filter((item) => item.id !== record?.id)
                    .map((item) => (
                      <SelectItem key={item.id} value={item.name}>
                        {item.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          <Field className={kind === 'categories' ? '' : 'md:col-span-2'}>
            <FieldLabel htmlFor='catalog-description'>{t('product.field.description')}</FieldLabel>
            <Textarea
              id='catalog-description'
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='catalog-image'>{t('product.field.image')}</FieldLabel>
            <Input
              id='catalog-image'
              type='file'
              accept='image/png,image/jpeg'
              onChange={(event) => setImageName(event.target.files?.[0]?.name ?? null)}
            />
          </Field>
          <Field>
            <FieldLabel>{t('customer.field.status')} *</FieldLabel>
            <RadioGroup
              value={status}
              onValueChange={(value) => setStatus(value as 'active' | 'inactive')}
              className='flex gap-5'
            >
              <label className='flex items-center gap-2'>
                <RadioGroupItem value='active' />
                {t('customer.status.active')}
              </label>
              <label className='flex items-center gap-2'>
                <RadioGroupItem value='inactive' />
                {t('customer.status.inactive')}
              </label>
            </RadioGroup>
          </Field>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='product-catalog-form'>
            {t('management.action.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
