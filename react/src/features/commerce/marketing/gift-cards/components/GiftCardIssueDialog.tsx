'use client';

import { useState } from 'react';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAccess } from '@core/access/AccessProvider';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { loadCustomerLookupPage } from '@services/api/customer/customerApi';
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
import type {
  GiftCardIssueInput,
  GiftCardRecord
} from '@services/api/marketing/gift-cards/giftCardTypes';
import {
  createGiftCardIssueSchema,
  type GiftCardIssueFormValues
} from '../schemas/giftCardIssueSchema';

interface GiftCardIssueDialogProps {
  open: boolean;
  card: GiftCardRecord;
  defaults: { notes?: string | null };
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onIssue: (values: GiftCardIssueInput) => Promise<void>;
}

export function GiftCardIssueDialog({
  open,
  card,
  defaults,
  saving,
  onOpenChange,
  onIssue
}: GiftCardIssueDialogProps) {
  const { t } = useI18n();
  const { can } = useAccess();
  const { selectedBranch } = usePosBranch();
  const [submitError, setSubmitError] = useState('');
  const canPickCustomer =
    can('customers.view') && can('gift_card_create_edit.fields.customer_id.update');
  const editDate = can('gift_card_create_edit.fields.payment_date.update');
  const editBank = can('gift_card_create_edit.fields.bank_info.update');
  const editNote = can('gift_card_create_edit.fields.notes.update');
  const defaultValues: GiftCardIssueFormValues = {
    customerId: '',
    issueAmount: undefined,
    paymentType: 'cash',
    paymentDate: '',
    bankAccountNumber: '',
    bankTransactionNumber: '',
    bankDate: '',
    note: defaults.notes ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createGiftCardIssueSchema(t) },
    onSubmit: async ({ value }) => {
      if (value.issueAmount === undefined) return;
      setSubmitError('');
      try {
        await onIssue({
          customerId: canPickCustomer && value.customerId ? Number(value.customerId) : undefined,
          issueAmount: value.issueAmount,
          paymentType: value.paymentType,
          paymentDate: editDate && value.paymentDate ? value.paymentDate : undefined,
          bankAccountNumber: value.bankAccountNumber || undefined,
          bankTransactionNumber: value.bankTransactionNumber || undefined,
          bankDate: value.bankDate || undefined,
          note: editNote ? value.note : undefined
        });
      } catch (reason) {
        setSubmitError(reason instanceof Error ? reason.message : String(reason));
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>{t('marketing.cards.issue.title')}</DialogTitle>
          <DialogDescription>{card.barcode}</DialogDescription>
        </DialogHeader>
        <form
          id='gift-card-issue-form'
          className='min-h-0 overflow-y-auto px-6 py-5'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            {canPickCustomer && (
              <form.AppField
                name='customerId'
                children={(field) => (
                  <field.ComboboxField
                    label={t('marketing.cards.assign.customer')}
                    placeholder={t('marketing.cards.issue.noCustomer')}
                    loadPage={loadCustomerLookupPage}
                    lookupKey={['customer-options', selectedBranch.id]}
                    clearable
                  />
                )}
              />
            )}
            <form.AppField
              name='issueAmount'
              children={(field) => (
                <field.TextField
                  type='number'
                  min={0.01}
                  step='0.01'
                  label={t('marketing.cards.issue.amount')}
                  required
                />
              )}
            />
            <form.AppField
              name='paymentType'
              children={(field) => (
                <field.SelectField
                  label={t('marketing.cards.issue.paymentType')}
                  required
                  options={[
                    { value: 'cash', label: t('marketing.cards.issue.cash') },
                    ...(editBank
                      ? [{ value: 'bank', label: t('marketing.cards.issue.bank') }]
                      : []),
                    { value: 'online', label: t('marketing.cards.issue.online') }
                  ]}
                />
              )}
            />
            {editDate && (
              <form.AppField
                name='paymentDate'
                children={(field) => (
                  <field.TextField
                    type='datetime-local'
                    label={t('marketing.cards.issue.paymentDate')}
                  />
                )}
              />
            )}
            <form.Subscribe selector={(state) => state.values.paymentType}>
              {(paymentType) =>
                paymentType === 'bank' && editBank ? (
                  <div className='grid gap-3 rounded-md border p-3 sm:grid-cols-2'>
                    <form.AppField
                      name='bankAccountNumber'
                      children={(field) => (
                        <field.TextField
                          label={t('marketing.cards.issue.accountNumber')}
                          required
                        />
                      )}
                    />
                    <form.AppField
                      name='bankTransactionNumber'
                      children={(field) => (
                        <field.TextField
                          label={t('marketing.cards.issue.transactionNumber')}
                          required
                        />
                      )}
                    />
                    <form.AppField
                      name='bankDate'
                      children={(field) => (
                        <field.TextField
                          type='date'
                          label={t('marketing.cards.issue.bankDate')}
                          required
                        />
                      )}
                    />
                  </div>
                ) : null
              }
            </form.Subscribe>
            {editNote && (
              <form.AppField
                name='note'
                children={(field) => (
                  <field.TextareaField
                    label={t('marketing.cards.field.note')}
                    rows={3}
                    maxLength={1000}
                    showCount
                  />
                )}
              />
            )}
            {submitError ? (
              <p role='alert' className='text-sm text-destructive'>
                {submitError}
              </p>
            ) : null}
          </FieldGroup>
        </form>
        <DialogFooter className='mx-0 mb-0 border-t px-6 py-4'>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <form.AppForm>
            <form.SubmitButton form='gift-card-issue-form' disabled={saving}>
              {t('marketing.cards.issue.action')}
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
