'use client';

import { useState, type FormEvent } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import type { TranslationKey } from '@core/i18n/i18n';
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
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet
} from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { RadioGroup, RadioGroupItem } from '@shared/components/ui/RadioGroup';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@shared/components/ui/Select';
import { Switch } from '@shared/components/ui/Switch';
import { cn } from '@shared/lib/utils';
import type { SalesRepresentativeRecord as ManagementRecord } from '../data/salesRepresentativeRecords';

type ManagementRecordKind = 'roles' | 'stores' | 'salesRepresentatives';

interface ManagementFormDialogProps {
  kind: ManagementRecordKind;
  open: boolean;
  record?: ManagementRecord;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Omit<ManagementRecord, 'id'>, id?: string) => void;
}

interface TextFieldProps {
  id: string;
  label: TranslationKey;
  value: string;
  onChange: (value: string) => void;
  placeholder?: TranslationKey;
  required?: boolean;
  type?: string;
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  required,
  type = 'text'
}: TextFieldProps) {
  const { t } = useI18n();

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {t(label)} {required ? <span className='text-destructive'>*</span> : null}
      </FieldLabel>
      <Input
        id={id}
        type={type}
        value={value}
        required={required}
        placeholder={placeholder ? t(placeholder) : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

function getDialogCopy(kind: ManagementRecordKind) {
  switch (kind) {
    case 'roles':
      return {
        title: 'management.roleForm.title',
        description: 'management.roleForm.description'
      } as const;
    case 'stores':
      return {
        title: 'management.storeForm.title',
        description: 'management.storeForm.description'
      } as const;
    case 'salesRepresentatives':
      return {
        title: 'management.salesRepresentativeForm.title',
        description: 'management.salesRepresentativeForm.description'
      } as const;
  }
}

function getDialogSize(kind: ManagementRecordKind) {
  switch (kind) {
    case 'roles':
      return 'sm:max-w-lg';
    case 'stores':
      return 'sm:max-w-4xl';
    case 'salesRepresentatives':
      return 'sm:max-w-3xl';
  }
}

export function SalesRepresentativeFormDialog(props: ManagementFormDialogProps) {
  return props.open ? (
    <ManagementFormDialogContent key={props.record?.id ?? 'create'} {...props} />
  ) : null;
}

function ManagementFormDialogContent({
  kind,
  open,
  record,
  onOpenChange,
  onSave
}: ManagementFormDialogProps) {
  const { t } = useI18n();
  const copy = getDialogCopy(kind);
  const [values, setValues] = useState<Record<string, string>>(() => ({
    code: record?.code ?? '',
    name: record?.name ?? '',
    address: record?.address === '—' ? '' : (record?.address ?? ''),
    phone: record?.phone ?? '',
    manager: record?.manager ?? '',
    cashier: record?.cashier ?? '',
    warehouse: record?.warehouse ?? '',
    status: record?.status ?? 'active',
    returnCodeRequired: record?.returnCodeRequired ?? 'false',
    email: record?.email ?? '',
    bonusMethod: record?.bonusMethod === 'staged' ? 'staged' : 'flat',
    bonusPercent: (record?.bonusPercent ?? '0').replace('%', ''),
    bonusStages: record?.bonusStages ?? '—'
  }));
  const formId = `management-${kind}-form`;
  const isEdit = Boolean(record);

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;

    if (kind === 'roles') {
      onSave({ name: values.name.trim() }, record?.id);
    } else if (kind === 'stores') {
      onSave(
        {
          code: values.code.trim(),
          name: values.name.trim(),
          address: values.address.trim() || '—',
          phone: values.phone.trim(),
          manager: values.manager,
          cashier: values.cashier,
          warehouse: values.warehouse,
          status: values.status,
          returnCodeRequired: values.returnCodeRequired
        },
        record?.id
      );
    } else {
      onSave(
        {
          name: values.name.trim(),
          email: values.email.trim(),
          bonusMethod: values.bonusMethod,
          bonusPercent: `${values.bonusPercent || '0'}%`,
          bonusStages: values.bonusMethod === 'staged' ? values.bonusStages : '—'
        },
        record?.id
      );
    }

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 [&>[data-slot=dialog-close]]:size-8',
          getDialogSize(kind)
        )}
      >
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {isEdit ? `${t('management.action.edit')}: ${record?.name ?? ''}` : t(copy.title)}
          </DialogTitle>
          <DialogDescription>{t(copy.description)}</DialogDescription>
        </DialogHeader>

        <ScrollArea className='min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]]:overscroll-contain'>
          <form id={formId} className='px-6 py-5' onSubmit={submit}>
            <FieldGroup className='gap-7'>
              <FieldSet>
                <FieldLegend>{t(copy.title)}</FieldLegend>
                {kind === 'roles' ? (
                  <div className='grid grid-cols-1 gap-4'>
                    <TextField
                      id={`${formId}-name`}
                      label='management.field.name'
                      placeholder='management.placeholder.name'
                      value={values.name}
                      required
                      onChange={(value) => setValue('name', value)}
                    />
                  </div>
                ) : null}

                {kind === 'stores' ? (
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <TextField
                      id={`${formId}-code`}
                      label='management.field.code'
                      value={values.code}
                      onChange={(value) => setValue('code', value)}
                    />
                    <TextField
                      id={`${formId}-name`}
                      label='management.field.name'
                      placeholder='management.placeholder.name'
                      value={values.name}
                      required
                      onChange={(value) => setValue('name', value)}
                    />
                    <TextField
                      id={`${formId}-address`}
                      label='management.field.address'
                      value={values.address}
                      onChange={(value) => setValue('address', value)}
                    />
                    <TextField
                      id={`${formId}-phone`}
                      label='management.field.phone'
                      type='tel'
                      value={values.phone}
                      onChange={(value) => setValue('phone', value)}
                    />
                    <ManagementSelect
                      id={`${formId}-manager`}
                      label='management.field.manager'
                      placeholder='management.placeholder.manager'
                      value={values.manager}
                      options={[{ value: 'manager-1', label: 'Manager' }]}
                      onChange={(value) => setValue('manager', value)}
                    />
                    <ManagementSelect
                      id={`${formId}-cashier`}
                      label='management.field.cashier'
                      placeholder='management.placeholder.cashier'
                      value={values.cashier}
                      options={[{ value: 'cashier-1', label: 'Kassir 1' }]}
                      onChange={(value) => setValue('cashier', value)}
                    />
                    <ManagementSelect
                      id={`${formId}-warehouse`}
                      label='management.field.warehouse'
                      placeholder='management.placeholder.warehouse'
                      value={values.warehouse}
                      options={[{ value: 'main', label: t('management.option.mainWarehouse') }]}
                      onChange={(value) => setValue('warehouse', value)}
                    />
                    <Field>
                      <FieldLabel>{t('management.field.status')}</FieldLabel>
                      <RadioGroup
                        value={values.status}
                        onValueChange={(value) => setValue('status', value)}
                        className='flex min-h-9 flex-wrap items-center gap-5'
                      >
                        <Field orientation='horizontal'>
                          <RadioGroupItem value='active' id={`${formId}-active`} />
                          <FieldLabel htmlFor={`${formId}-active`}>
                            {t('management.status.active')}
                          </FieldLabel>
                        </Field>
                        <Field orientation='horizontal'>
                          <RadioGroupItem value='inactive' id={`${formId}-inactive`} />
                          <FieldLabel htmlFor={`${formId}-inactive`}>
                            {t('management.status.inactive')}
                          </FieldLabel>
                        </Field>
                      </RadioGroup>
                    </Field>
                    <Field orientation='horizontal' className='md:col-span-2'>
                      <Switch
                        id={`${formId}-return-code`}
                        checked={values.returnCodeRequired === 'true'}
                        onCheckedChange={(checked) =>
                          setValue('returnCodeRequired', String(checked))
                        }
                      />
                      <FieldLabel htmlFor={`${formId}-return-code`}>
                        {t('management.field.returnCode')}
                      </FieldLabel>
                    </Field>
                  </div>
                ) : null}

                {kind === 'salesRepresentatives' ? (
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <TextField
                      id={`${formId}-name`}
                      label='management.field.name'
                      placeholder='management.placeholder.name'
                      value={values.name}
                      required
                      onChange={(value) => setValue('name', value)}
                    />
                    <TextField
                      id={`${formId}-email`}
                      label='management.field.email'
                      placeholder='management.placeholder.email'
                      type='email'
                      value={values.email}
                      onChange={(value) => setValue('email', value)}
                    />
                    <Field className='md:col-span-2'>
                      <FieldLabel>{t('management.field.bonusMethod')}</FieldLabel>
                      <RadioGroup
                        value={values.bonusMethod}
                        onValueChange={(value) => setValue('bonusMethod', value)}
                        className='flex min-h-9 flex-wrap items-center gap-5'
                      >
                        <Field orientation='horizontal'>
                          <RadioGroupItem value='flat' id={`${formId}-flat`} />
                          <FieldLabel htmlFor={`${formId}-flat`}>
                            {t('management.bonus.flat')}
                          </FieldLabel>
                        </Field>
                        <Field orientation='horizontal'>
                          <RadioGroupItem value='staged' id={`${formId}-staged`} />
                          <FieldLabel htmlFor={`${formId}-staged`}>
                            {t('management.bonus.staged')}
                          </FieldLabel>
                        </Field>
                      </RadioGroup>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`${formId}-bonus-percent`}>
                        {t('management.field.bonusPercent')}
                      </FieldLabel>
                      <div className='flex'>
                        <Input
                          id={`${formId}-bonus-percent`}
                          type='number'
                          min='0'
                          max='100'
                          step='0.01'
                          value={values.bonusPercent}
                          className='rounded-r-none'
                          onChange={(event) => setValue('bonusPercent', event.target.value)}
                        />
                        <span className='bg-muted flex items-center rounded-r-md border border-l-0 border-input px-3 text-sm'>
                          %
                        </span>
                      </div>
                      <FieldDescription>{t('management.field.bonusHint')}</FieldDescription>
                    </Field>
                  </div>
                ) : null}
              </FieldSet>
            </FieldGroup>
          </form>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' size='lg' type='button' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button form={formId} size='lg' type='submit'>
            {t('management.action.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ManagementSelectProps {
  id: string;
  label: TranslationKey;
  placeholder: TranslationKey;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

function ManagementSelect({
  id,
  label,
  placeholder,
  value,
  options,
  onChange
}: ManagementSelectProps) {
  const { t } = useI18n();

  return (
    <Field>
      <FieldLabel htmlFor={id}>{t(label)}</FieldLabel>
      <Select value={value} onValueChange={(nextValue) => onChange(nextValue ?? '')}>
        <SelectTrigger id={id} className='w-full'>
          <SelectValue placeholder={t(placeholder)} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
