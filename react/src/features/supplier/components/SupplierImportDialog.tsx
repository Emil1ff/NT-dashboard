'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeSupplierImport,
  importSuppliers,
  selectSupplierActionStatus,
  selectSupplierImportOpen
} from '@core/store/slices/supplierSlice';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Field, FieldDescription, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import type { SupplierInput } from '@services/api/supplier/supplierTypes';

function downloadSample() {
  const content =
    'firstName,lastName,email,phone,company,position,status\nApple,Təchizat,supplier@example.az,+994501234567,Demo Tech,Menecer,active';
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'suppliers-sample.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function SupplierImportDialog() {
  const dispatch = useAppDispatch();
  const open = useAppSelector(selectSupplierImportOpen);
  const status = useAppSelector(selectSupplierActionStatus);
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);

  function close() {
    dispatch(closeSupplierImport());
    setFile(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      toast.error(t('supplier.import.fileRequired'));
      return;
    }
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error(t('supplier.import.csvRequired'));
      return;
    }

    const records = parseSupplierCsv(await file.text());
    if (!records.length) {
      toast.error(t('supplier.import.empty'));
      return;
    }

    try {
      await dispatch(importSuppliers(records)).unwrap();
      toast.success(t('supplier.import.success', { count: records.length }));
      setFile(null);
    } catch {
      toast.error(t('supplier.import.error'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_auto] gap-0 overflow-clip p-0 sm:max-w-lg [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('supplier.import.title')}</DialogTitle>
          <DialogDescription>{t('supplier.import.description')}</DialogDescription>
        </DialogHeader>
        <form id='supplier-import-form' className='grid gap-5 px-6 py-5' onSubmit={submit}>
          <Field>
            <FieldLabel htmlFor='supplier-import-file'>{t('supplier.import.file')}</FieldLabel>
            <Input
              id='supplier-import-file'
              type='file'
              accept='.csv,.xls,.xlsx,text/csv'
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <FieldDescription>{t('supplier.import.hint')}</FieldDescription>
          </Field>
          <Button type='button' variant='outline' className='w-fit' onClick={downloadSample}>
            <Icons.fileTypeCsv data-icon='inline-start' />
            {t('supplier.import.sample')}
          </Button>
        </form>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' type='button' onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button type='submit' form='supplier-import-form' disabled={status === 'loading'}>
            <Icons.upload data-icon='inline-start' />
            {t('supplier.import.action')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function parseSupplierCsv(content: string): SupplierInput[] {
  const lines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(Boolean);
  const headerLine = lines.shift();
  if (!headerLine) return [];
  const separator = headerLine.includes(';') ? ';' : headerLine.includes('\t') ? '\t' : ',';
  const headers = headerLine.split(separator).map(normalizeCell);

  return lines.flatMap((line) => {
    const values = line.split(separator).map(normalizeCell);
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
    if (!row.firstName || !row.lastName || !row.phone) return [];

    return [
      {
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email ?? '',
        phone: row.phone,
        company: row.company ?? '',
        position: row.position ?? '',
        addressLine1: row.addressLine1 ?? '',
        addressLine2: row.addressLine2 ?? '',
        country: row.country ?? 'az',
        region: row.region ?? '',
        city: row.city ?? '',
        postalCode: row.postalCode ?? '',
        shortAddress: row.shortAddress ?? '',
        avatarName: null,
        status: row.status === 'inactive' ? 'inactive' : 'active'
      } satisfies SupplierInput
    ];
  });
}

function normalizeCell(value: string) {
  return value.trim().replace(/^"|"$/g, '').replaceAll('""', '"');
}
