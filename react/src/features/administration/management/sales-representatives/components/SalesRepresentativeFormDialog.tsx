'use client';

import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppSelector } from '@core/store/hooks';
import { selectCurrentUser } from '@core/store/slices/authSlice';
import {
  getSalesRepresentativeEditOptions,
  type SalesRepresentativeEditOptions,
  type SalesRepresentativeInput
} from '@services/api/management/sales-representatives/salesRepresentativeApi';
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
import { FieldError, FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import {
  createSalesRepresentativeSchema,
  type SalesRepresentativeFormValues
} from '../schemas/salesRepresentativeSchema';

interface FormProps {
  open: boolean;
  id?: string;
  onOpenChange: (open: boolean) => void;
  onSave: (values: SalesRepresentativeInput, id?: string) => Promise<void>;
}

export function SalesRepresentativeFormDialog(props: FormProps) {
  const { t } = useI18n();
  const { access } = useAccess();
  const actor = useAppSelector(selectCurrentUser)?.id;
  const query = useQuery({
    queryKey: ['sale-representative-edit', actor, access.branch_id, access.permissions, props.id],
    queryFn: ({ signal }) => getSalesRepresentativeEditOptions(props.id!, signal),
    enabled: props.open && Boolean(props.id),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false
  });
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {t(
              props.id
                ? 'management.salesRepresentatives.editTitle'
                : 'management.salesRepresentatives.createTitle'
            )}
          </DialogTitle>
          <DialogDescription>{t('management.salesRepresentatives.description')}</DialogDescription>
        </DialogHeader>
        {props.open &&
          (props.id && (query.isPending || query.isFetching) ? (
            <p role='status' className='px-6 py-5 text-muted-foreground'>
              {t('common.loading')}
            </p>
          ) : props.id && query.isError ? (
            <p role='alert' className='px-6 py-5 text-destructive'>
              {query.error.message}
            </p>
          ) : (
            <RepresentativeFields {...props} options={query.data} />
          ))}
      </DialogContent>
    </Dialog>
  );
}

function RepresentativeFields({
  id,
  options,
  onOpenChange,
  onSave
}: FormProps & { options?: SalesRepresentativeEditOptions }) {
  const formId = useId();
  const { t } = useI18n();
  const { can } = useAccess();
  const [error, setError] = useState('');
  const editable = {
    name: id
      ? options?.name !== undefined
      : can('sale_representative_create_edit.fields.name.update'),
    email: id
      ? options?.email !== undefined
      : can('sale_representative_create_edit.fields.email.update'),
    method: id
      ? options?.bonus_method !== undefined
      : can('sale_representative_create_edit.fields.bonus_method.update'),
    percent: id
      ? options?.bonus_percent !== undefined
      : can('sale_representative_create_edit.fields.bonus_percent.update'),
    base: id
      ? options?.bonus_percent_tier_base !== undefined
      : can('sale_representative_create_edit.fields.bonus_percent_tier_base.update'),
    tiers: id
      ? options?.bonus_tiers !== undefined
      : can('sale_representative_create_edit.fields.bonus_tiers.update')
  };
  const form = useAppForm({
    defaultValues: {
      name: editable.name ? (options?.name ?? '') : undefined,
      email: editable.email ? (options?.email ?? '') : undefined,
      method: editable.method ? (options?.bonus_method === 2 ? '2' : '1') : undefined,
      percent: options?.bonus_percent == null ? undefined : Number(options.bonus_percent),
      base:
        options?.bonus_percent_tier_base == null
          ? undefined
          : Number(options.bonus_percent_tier_base),
      tiers: editable.tiers
        ? (options?.bonus_tiers ?? []).map((tier) => ({
            min: tier.min ?? undefined,
            max: tier.max ?? undefined,
            percent: tier.percent
          }))
        : undefined
    } as SalesRepresentativeFormValues,
    validators: { onSubmit: createSalesRepresentativeSchema(t) },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await onSave(
          {
            name: value.name?.trim(),
            email: editable.email ? value.email?.trim() || null : undefined,
            bonus_method: value.method === undefined ? undefined : value.method === '2' ? 2 : 1,
            bonus_percent:
              editable.percent && value.method !== '2' ? (value.percent ?? null) : undefined,
            bonus_percent_tier_base:
              editable.base && value.method !== '1' ? (value.base ?? null) : undefined,
            tiers:
              value.method === '1'
                ? undefined
                : value.tiers?.map((tier) => ({
                    min: tier.min ?? null,
                    max: tier.max ?? null,
                    percent: tier.percent ?? 0
                  }))
          },
          id
        );
        onOpenChange(false);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    }
  });

  return (
    <>
      <form
        id={formId}
        className='min-h-0 overflow-y-auto px-6 py-5'
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <FieldGroup>
          <div className='grid gap-4 sm:grid-cols-2'>
            {editable.name && (
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField label={t('management.table.name')} required maxLength={100} />
                )}
              />
            )}
            {editable.email && (
              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label={t('management.table.email')}
                    type='email'
                    maxLength={255}
                  />
                )}
              />
            )}
            {editable.method && (
              <form.AppField
                name='method'
                children={(field) => (
                  <field.SelectField
                    label={t('management.table.bonusMethod')}
                    options={[
                      { value: '1', label: t('management.bonus.flat') },
                      { value: '2', label: t('management.bonus.staged') }
                    ]}
                  />
                )}
              />
            )}
            <form.Subscribe
              selector={(state) => state.values.method}
              children={(method) => (
                <>
                  {editable.percent && method !== '2' && (
                    <form.AppField
                      name='percent'
                      children={(field) => (
                        <field.TextField
                          label={t('management.table.bonusPercent')}
                          type='number'
                          min={0}
                          max={100}
                          step='0.01'
                        />
                      )}
                    />
                  )}
                  {editable.base && method !== '1' && (
                    <form.AppField
                      name='base'
                      children={(field) => (
                        <field.TextField
                          label={t('marketing.cards.assign.tierBase')}
                          type='number'
                          min={0}
                          max={100}
                          step='0.01'
                        />
                      )}
                    />
                  )}
                </>
              )}
            />
          </div>
          <form.Subscribe
            selector={(state) => state.values.method}
            children={(method) =>
              editable.tiers &&
              method !== '1' && (
                <form.AppField
                  name='tiers'
                  mode='array'
                  children={(tiers) => (
                    <fieldset className='space-y-3 rounded-lg border p-4'>
                      <legend className='px-1 text-sm font-medium'>
                        {t('management.table.bonusStages')}
                      </legend>
                      {(tiers.state.value ?? []).map((_tier, index) => (
                        <div
                          key={index}
                          className='grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-start gap-2'
                        >
                          {(['min', 'max', 'percent'] as const).map((key) => (
                            <form.AppField
                              name={`tiers[${index}].${key}`}
                              key={key}
                              children={(field) => (
                                <field.TextField
                                  label={t(
                                    key === 'min'
                                      ? 'management.bonus.minimum'
                                      : key === 'max'
                                        ? 'management.bonus.maximum'
                                        : 'management.table.bonusPercent'
                                  )}
                                  type='number'
                                  min={0}
                                  max={key === 'percent' ? 100 : undefined}
                                  step='0.01'
                                />
                              )}
                            />
                          ))}
                          <Button
                            className='mt-6'
                            type='button'
                            variant='outline'
                            size='icon'
                            aria-label={t('customer.actions.delete')}
                            onClick={() => void tiers.removeValue(index)}
                          >
                            <Icons.trash aria-hidden='true' />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type='button'
                        variant='outline'
                        onClick={() =>
                          void tiers.pushValue({
                            min: undefined,
                            max: undefined,
                            percent: undefined
                          })
                        }
                      >
                        <Icons.add data-icon='inline-start' aria-hidden='true' />
                        {t('management.bonus.addTier')}
                      </Button>
                      <FieldError errors={tiers.state.meta.errors} />
                    </fieldset>
                  )}
                />
              )
            }
          />
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
        </FieldGroup>
      </form>
      <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
        {can('sale_representative_create_edit.fields.form_button_cancel.update') && (
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
        )}
        <form.AppForm>
          <form.SubmitButton form={formId} disabled={!Object.values(editable).some(Boolean)}>
            {t('management.action.save')}
          </form.SubmitButton>
        </form.AppForm>
      </DialogFooter>
    </>
  );
}
