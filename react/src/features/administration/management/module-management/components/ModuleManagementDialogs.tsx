'use client';

import { useId, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@core/i18n/I18nProvider';
import {
  getModulePrice,
  reviewModuleRequest,
  saveModulePrice,
  setModuleActivation,
  type ManagedModule,
  type ModulePriceInput,
  type ModulePurchase,
  type RequestReviewInput
} from '@services/api/management/module-management/moduleManagementApi';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { FieldGroup } from '@shared/components/ui/Field';
import { useAppForm } from '@shared/lib/form';
import {
  activationSchema,
  modulePriceSchema,
  requestReviewSchema
} from '../schemas/moduleManagementSchema';

type MutationProps = { onSaved: () => void };
type UpdateProps = MutationProps & { entry: ManagedModule; onClose: () => void };

function ManagementDialog({
  title,
  description,
  footer,
  children,
  onClose
}: {
  title: string;
  description: string;
  footer?: ReactNode;
  children: ReactNode;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-2xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className='min-h-0 space-y-4 overflow-y-auto px-6 py-5'>{children}</div>
        <DialogFooter className='mx-0 mb-0 rounded-b-xl px-6 py-4'>
          <Button variant='outline' onClick={onClose}>
            {t('common.close')}
          </Button>
          {footer}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ModulePriceDialog(props: UpdateProps) {
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ['managed-module-price', props.entry.key],
    queryFn: ({ signal }) => getModulePrice(props.entry.key, signal),
    retry: false,
    gcTime: 0
  });
  if (!query.data) {
    return (
      <ManagementDialog
        title={t('moduleAdmin.price')}
        description={props.entry.name}
        onClose={props.onClose}
      >
        {query.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {query.error.message}
          </p>
        ) : (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('common.loading')}
          </p>
        )}
      </ManagementDialog>
    );
  }
  return <ModulePriceFields {...props} product={query.data.product} />;
}

function ModulePriceFields({
  entry,
  product,
  onSaved,
  onClose
}: UpdateProps & { product: Partial<ModulePriceInput> }) {
  const formId = useId();
  const { t } = useI18n();
  const [error, setError] = useState('');
  const form = useAppForm({
    defaultValues: {
      price: product.price == null ? '' : String(product.price),
      currency: product.currency ?? 'AZN',
      billing_period: product.billing_period ?? 'monthly',
      is_sellable: product.is_sellable ?? false,
      summary: product.summary ?? '',
      description: product.description ?? ''
    },
    validators: { onSubmit: modulePriceSchema },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await saveModulePrice(entry.key, {
          ...value,
          price: value.price.trim().replace(',', '.') || null
        });
        onSaved();
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    }
  });
  return (
    <ManagementDialog
      title={t('moduleAdmin.price')}
      description={entry.name}
      onClose={onClose}
      footer={
        <form.AppForm>
          <form.SubmitButton form={formId}>{t('management.action.save')}</form.SubmitButton>
        </form.AppForm>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup>
          <div className='grid gap-4 sm:grid-cols-3'>
            <form.AppField
              name='price'
              children={(field) => (
                <field.TextField
                  label={t('moduleStore.price')}
                  inputMode='decimal'
                  placeholder={t('moduleAdmin.negotiated')}
                />
              )}
            />
            <form.AppField
              name='currency'
              children={(field) => (
                <field.TextField label={t('moduleAdmin.currency')} required maxLength={8} />
              )}
            />
            <form.AppField
              name='billing_period'
              children={(field) => (
                <field.SelectField
                  label={t('moduleAdmin.period')}
                  required
                  options={(['monthly', 'yearly', 'one_time'] as const).map((value) => ({
                    value,
                    label: t(`moduleAdmin.${value}`)
                  }))}
                />
              )}
            />
          </div>
          <form.AppField
            name='is_sellable'
            children={(field) => <field.SwitchField label={t('moduleAdmin.sellable')} />}
          />
          <form.AppField
            name='summary'
            children={(field) => (
              <field.TextField label={t('moduleAdmin.summary')} maxLength={255} />
            )}
          />
          <form.AppField
            name='description'
            children={(field) => (
              <field.TextareaField label={t('moduleAdmin.description')} rows={4} maxLength={5000} />
            )}
          />
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
        </FieldGroup>
      </form>
    </ManagementDialog>
  );
}

export function ModuleActivationDialog({ entry, onSaved, onClose }: UpdateProps) {
  const formId = useId();
  const { t } = useI18n();
  const [error, setError] = useState('');
  const activate = !entry.is_active;
  const action = t(activate ? 'moduleAdmin.enable' : 'moduleAdmin.disable');
  const form = useAppForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: activationSchema(!activate, t('customer.validation.required')) },
    onSubmit: async ({ value }) => {
      setError('');
      try {
        await setModuleActivation(entry.key, activate, value.reason.trim());
        onSaved();
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    }
  });
  return (
    <ManagementDialog
      title={action}
      description={entry.name}
      onClose={onClose}
      footer={
        <form.AppForm>
          <form.SubmitButton variant={activate ? 'default' : 'destructive'} form={formId}>
            {action}
          </form.SubmitButton>
        </form.AppForm>
      }
    >
      <p className='text-sm text-muted-foreground'>
        {t('moduleAdmin.activationImpact')}{' '}
        {t(activate ? 'moduleAdmin.confirmEnable' : 'moduleAdmin.confirmDisable')}
      </p>
      {entry.active_branches.length > 0 && (
        <div className='rounded-lg border p-3 text-sm'>
          <strong>{t('moduleAdmin.branches')}</strong>
          <p className='mt-1 text-muted-foreground'>
            {entry.active_branches.map(({ name }) => name).join(', ')}
          </p>
        </div>
      )}
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField
          name='reason'
          children={(field) => (
            <field.TextareaField
              label={t('moduleAdmin.reason')}
              required={!activate}
              maxLength={1000}
              rows={3}
            />
          )}
        />
      </form>
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </ManagementDialog>
  );
}

type ReviewStatus = RequestReviewInput['status'];

export function availableRequestActions(entry: ModulePurchase): ReviewStatus[] {
  if (!entry.store_id || entry.branch_available === false) return [];
  const actions: ReviewStatus[] = [];
  const pending = entry.status === 'pending';
  const open = pending || entry.status === 'contacted';
  if (pending) actions.push('contacted');
  if (open && entry.terms.payment_required) actions.push('payment_confirmed');
  if (
    (open && !entry.terms.payment_required) ||
    (entry.terms.payment_required && entry.status === 'payment_confirmed')
  )
    actions.push('approved');
  if (entry.status !== 'rejected') actions.push('rejected');
  return actions;
}

export function ModuleRequestDialog({
  entry,
  onSaved,
  onClose
}: MutationProps & { entry: ModulePurchase; onClose: () => void }) {
  const formId = useId();
  const { t } = useI18n();
  const [error, setError] = useState('');
  const actions = availableRequestActions(entry);
  const recurring = entry.terms.payment_required && entry.terms.billing_period !== 'one_time';
  const form = useAppForm({
    defaultValues: {
      status: actions[0] ?? 'rejected',
      validity: (recurring ? 'months' : 'unlimited') as NonNullable<RequestReviewInput['validity']>,
      months: entry.terms.billing_period === 'yearly' ? '12' : '1',
      expiresAt: '',
      reason: ''
    },
    validators: { onSubmit: requestReviewSchema(t('customer.validation.required')) },
    onSubmit: async ({ value }) => {
      if (!actions.includes(value.status)) return;
      setError('');
      try {
        await reviewModuleRequest(entry.id, {
          status: value.status,
          ...(value.status === 'approved' && {
            validity: value.validity,
            duration_months: value.validity === 'months' ? Number(value.months) : undefined,
            expires_at: value.validity === 'date' ? value.expiresAt : undefined
          }),
          reason: value.status === 'rejected' ? value.reason.trim() : undefined
        });
        onSaved();
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    }
  });
  return (
    <ManagementDialog
      title={t('moduleAdmin.review')}
      description={entry.module_name}
      onClose={onClose}
      footer={
        actions.length > 0 && (
          <form.AppForm>
            <form.SubmitButton form={formId}>{t('management.action.save')}</form.SubmitButton>
          </form.AppForm>
        )
      }
    >
      <dl className='grid gap-3 rounded-lg border bg-muted/30 p-3 text-sm sm:grid-cols-2'>
        <div>
          <dt className='text-muted-foreground'>{t('moduleAdmin.branch')}</dt>
          <dd>{entry.store_name ?? (entry.store_id || t('moduleAdmin.legacyBranch'))}</dd>
        </div>
        <div>
          <dt className='text-muted-foreground'>{t('moduleAdmin.requester')}</dt>
          <dd>{entry.requester_name || entry.requested_by}</dd>
        </div>
        <div>
          <dt className='text-muted-foreground'>{t('moduleStore.price')}</dt>
          <dd>
            {entry.terms.price == null
              ? t('moduleAdmin.negotiated')
              : `${entry.terms.price} ${entry.terms.currency}`}{' '}
            · {t(`moduleAdmin.${entry.terms.billing_period}`)}
          </dd>
        </div>
        <div>
          <dt className='text-muted-foreground'>{t('moduleStore.status')}</dt>
          <dd>{t(`moduleStore.${entry.status}`)}</dd>
        </div>
        {entry.contact_note && (
          <div className='sm:col-span-2'>
            <dt className='text-muted-foreground'>{t('moduleStore.note')}</dt>
            <dd>{entry.contact_note}</dd>
          </div>
        )}
        {entry.payment_confirmed_at && (
          <div>
            <dt className='text-muted-foreground'>{t('moduleStore.payment_confirmed')}</dt>
            <dd>
              {[
                entry.payment_confirmed_by_name,
                entry.payment_confirmed_at.slice(0, 16).replace('T', ' ')
              ]
                .filter(Boolean)
                .join(' · ')}
            </dd>
          </div>
        )}
        {entry.review_reason && (
          <div className='sm:col-span-2'>
            <dt className='text-muted-foreground'>{t('moduleAdmin.reason')}</dt>
            <dd>{entry.review_reason}</dd>
          </div>
        )}
        {entry.status === 'approved' && (
          <div>
            <dt className='text-muted-foreground'>{t('moduleAdmin.date')}</dt>
            <dd>{entry.expires_at?.slice(0, 10) ?? t('moduleAdmin.unlimited')}</dd>
          </div>
        )}
      </dl>
      {(!entry.store_id || entry.branch_available === false) && (
        <p
          role='status'
          className='rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground'
        >
          {t('moduleAdmin.branchUnavailable')}
        </p>
      )}
      {actions.length > 0 && (
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='status'
              children={(field) => (
                <field.SelectField
                  label={t('moduleAdmin.selectedAction')}
                  required
                  options={actions.map((value) => ({ value, label: t(`moduleAdmin.${value}`) }))}
                />
              )}
            />
            <form.Subscribe
              selector={(state) => state.values.status}
              children={(status) =>
                status === 'rejected' ? (
                  <form.AppField
                    name='reason'
                    children={(field) => (
                      <field.TextareaField
                        label={t('moduleAdmin.reason')}
                        rows={3}
                        required
                        maxLength={1000}
                      />
                    )}
                  />
                ) : status === 'approved' ? (
                  <div className='grid gap-3 sm:grid-cols-2'>
                    <form.AppField
                      name='validity'
                      children={(field) => (
                        <field.SelectField
                          label={t('moduleAdmin.validity')}
                          required
                          options={[
                            { value: 'months', label: t('moduleAdmin.months') },
                            { value: 'date', label: t('moduleAdmin.date') },
                            {
                              value: 'unlimited',
                              label: t('moduleAdmin.unlimited'),
                              disabled: recurring
                            }
                          ]}
                        />
                      )}
                    />
                    <form.Subscribe
                      selector={(state) => state.values.validity}
                      children={(validity) =>
                        validity === 'months' ? (
                          <form.AppField
                            name='months'
                            children={(field) => (
                              <field.TextField
                                label={t('moduleAdmin.months')}
                                inputMode='numeric'
                                maxLength={2}
                                required
                              />
                            )}
                          />
                        ) : validity === 'date' ? (
                          <form.AppField
                            name='expiresAt'
                            children={(field) => (
                              <field.TextField label={t('moduleAdmin.date')} type='date' required />
                            )}
                          />
                        ) : null
                      }
                    />
                  </div>
                ) : null
              }
            />
          </FieldGroup>
        </form>
      )}
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </ManagementDialog>
  );
}
