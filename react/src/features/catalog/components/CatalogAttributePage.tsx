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
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@shared/components/ui/DropdownMenu';
import { Field, FieldDescription, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { RadioGroup, RadioGroupItem } from '@shared/components/ui/RadioGroup';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import type { DataTableFeatures } from '@shared/lib/dataTableFeatures';
import {
  deleteCatalogAttribute,
  getCatalogAttributes,
  saveCatalogAttribute
} from '@services/api/catalog/catalogApi';
import type {
  CatalogAttribute,
  CatalogAttributeElement,
  CatalogAttributeInput,
  CatalogResponse
} from '@services/api/catalog/catalogTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

let elementSequence = 0;

function newElement(): CatalogAttributeElement {
  elementSequence += 1;
  return {
    id: `attribute-element-${Date.now()}-${elementSequence}`,
    name: '',
    color: '#000000',
    imageName: null
  };
}

export function CatalogAttributePage({ data }: { data: CatalogResponse<CatalogAttribute> }) {
  const { t } = useI18n();
  const [items, setItems] = useState(data.items);
  const [editing, setEditing] = useState<CatalogAttribute | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  async function save(values: CatalogAttributeInput) {
    const response = await saveCatalogAttribute(values, editing?.id);
    setItems(response.items);
    setFormOpen(false);
    setEditing(null);
    toast.success(t(editing ? 'catalog.updated' : 'catalog.created'));
  }

  async function remove(id: number) {
    const response = await deleteCatalogAttribute(id);
    setItems(response.items);
    toast.success(t('catalog.deleted'));
  }

  async function refresh() {
    const response = await getCatalogAttributes();
    setItems(response.items);
    toast.success(t('catalog.refreshed'));
  }

  const columns = getAttributeColumns(
    t,
    (item) => {
      setEditing(item);
      setFormOpen(true);
    },
    remove
  );

  return (
    <PageContainer pageTitle={t('catalog.attributes.title')} scrollMode='contained'>
      <div className='flex min-h-0 flex-1 flex-col'>
        <DataListTable<CatalogAttribute, Omit<AttributeTableActionsProps, 'table'>>
          ariaLabel={t('catalog.attributes.title')}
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
          actionComponent={AttributeTableActions}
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
        <AttributeFormDialog
          key={editing?.id ?? 'create'}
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

function getAttributeColumns(
  t: Translate,
  onEdit: (item: CatalogAttribute) => void,
  onDelete: (id: number) => void
): ColumnDef<DataTableFeatures, CatalogAttribute>[] {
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
        <DataTableColumnHeader column={column} label={t('catalog.attributes.name')} />
      ),
      enableColumnFilter: true,
      meta: {
        label: t('catalog.attributes.name'),
        placeholder: t('catalog.search'),
        variant: 'text',
        icon: Icons.search
      },
      cell: ({ cell }) => <span className='font-medium'>{cell.getValue<string>()}</span>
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
        <AttributeRowActions item={row.original} onEdit={onEdit} onDelete={onDelete} />
      )
    }
  ];
}

function AttributeRowActions({
  item,
  onEdit,
  onDelete
}: {
  item: CatalogAttribute;
  onEdit: (item: CatalogAttribute) => void;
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

interface AttributeTableActionsProps {
  table: ReactTable<DataTableFeatures, CatalogAttribute, unknown>;
  onCreate: () => void;
  onRefresh: () => void;
}

function AttributeTableActions({ onCreate, onRefresh }: AttributeTableActionsProps) {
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

function AttributeFormDialog({
  record,
  open,
  onOpenChange,
  onSave
}: {
  record: CatalogAttribute | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CatalogAttributeInput) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(record?.name ?? '');
  const [status, setStatus] = useState<'active' | 'inactive'>(record?.status ?? 'active');
  const [elements, setElements] = useState<CatalogAttributeElement[]>(
    record?.elements.length ? record.elements.map((element) => ({ ...element })) : [newElement()]
  );
  const [submitted, setSubmitted] = useState(false);
  const nameInvalid = submitted && !name.trim();
  const elementsInvalid =
    submitted && (elements.length === 0 || elements.some((item) => !item.name.trim()));

  function updateElement(id: string, values: Partial<CatalogAttributeElement>) {
    setElements((current) =>
      current.map((element) => (element.id === id ? { ...element, ...values } : element))
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (!name.trim() || elements.length === 0 || elements.some((item) => !item.name.trim())) return;
    onSave({
      name: name.trim(),
      status,
      elements: elements.map((element) => ({ ...element, name: element.name.trim() }))
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-5xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(record ? 'catalog.form.editTitle' : 'catalog.form.createTitle', {
              entity: t('catalog.attributes.singular')
            })}
          </DialogTitle>
          <DialogDescription>{t('catalog.attributes.formDescription')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <form id='catalog-attribute-form' className='space-y-6 px-6 py-5' onSubmit={submit}>
            <Field data-invalid={nameInvalid}>
              <FieldLabel htmlFor='catalog-attribute-name'>
                {t('catalog.attributes.name')} *
              </FieldLabel>
              <Input
                id='catalog-attribute-name'
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={nameInvalid}
                aria-describedby='catalog-attribute-name-help'
              />
              <FieldDescription
                id='catalog-attribute-name-help'
                className={nameInvalid ? 'text-destructive' : undefined}
              >
                {nameInvalid
                  ? t('catalog.validation.nameRequired')
                  : t('catalog.attributes.nameHelp')}
              </FieldDescription>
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

            <div className='space-y-3'>
              <div className='hidden grid-cols-[minmax(12rem,1fr)_10rem_minmax(14rem,1fr)_auto] gap-3 px-3 text-sm font-medium md:grid'>
                <span>{t('catalog.attributes.elementName')}</span>
                <span>{t('catalog.attributes.color')}</span>
                <span>{t('catalog.attributes.image')}</span>
                <span className='sr-only'>{t('product.action.actions')}</span>
              </div>
              <div className='space-y-3'>
                {elements.map((element, index) => {
                  const elementInvalid = submitted && !element.name.trim();
                  return (
                    <div
                      key={element.id}
                      className='grid gap-3 rounded-xl border bg-muted/20 p-3 md:grid-cols-[minmax(12rem,1fr)_10rem_minmax(14rem,1fr)_auto] md:items-start'
                    >
                      <Field data-invalid={elementInvalid}>
                        <FieldLabel className='md:sr-only' htmlFor={`attribute-element-${index}`}>
                          {t('catalog.attributes.elementName')}
                        </FieldLabel>
                        <Input
                          id={`attribute-element-${index}`}
                          value={element.name}
                          placeholder={t('catalog.attributes.valuePlaceholder')}
                          aria-invalid={elementInvalid}
                          onChange={(event) =>
                            updateElement(element.id, { name: event.target.value })
                          }
                        />
                      </Field>
                      <Field>
                        <FieldLabel className='md:sr-only' htmlFor={`attribute-color-${index}`}>
                          {t('catalog.attributes.color')}
                        </FieldLabel>
                        <Input
                          id={`attribute-color-${index}`}
                          type='color'
                          className='h-10 w-full cursor-pointer p-1'
                          value={element.color}
                          onChange={(event) =>
                            updateElement(element.id, { color: event.target.value })
                          }
                        />
                      </Field>
                      <Field>
                        <FieldLabel className='md:sr-only' htmlFor={`attribute-image-${index}`}>
                          {t('catalog.attributes.image')}
                        </FieldLabel>
                        <Input
                          id={`attribute-image-${index}`}
                          type='file'
                          accept='image/png,image/jpeg'
                          onChange={(event) =>
                            updateElement(element.id, {
                              imageName: event.target.files?.[0]?.name ?? null
                            })
                          }
                        />
                      </Field>
                      <Button
                        type='button'
                        variant='outline'
                        size='icon'
                        className='text-destructive hover:text-destructive'
                        aria-label={t('catalog.attributes.removeElement', { index: index + 1 })}
                        onClick={() =>
                          setElements((current) => current.filter((item) => item.id !== element.id))
                        }
                      >
                        <Icons.trash className='size-4' />
                      </Button>
                    </div>
                  );
                })}
              </div>
              {elementsInvalid ? (
                <p className='text-destructive text-sm'>
                  {t('catalog.validation.elementRequired')}
                </p>
              ) : null}
              <Button
                type='button'
                variant='outline'
                onClick={() => setElements((current) => [...current, newElement()])}
              >
                <Icons.add data-icon='inline-start' />
                {t('catalog.attributes.addElement')}
              </Button>
            </div>
          </form>
        </ScrollArea>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='catalog-attribute-form'>
            {t('management.action.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
