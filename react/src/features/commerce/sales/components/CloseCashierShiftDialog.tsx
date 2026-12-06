import { useRef, useState } from 'react';
import { useStore } from '@tanstack/react-form';
import { useI18n } from '@core/i18n/I18nProvider';
import { closeCashierShift } from '@services/api/cashierShift/cashierShiftApi';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Field, FieldLabel } from '@shared/components/ui/Field';
import { Input } from '@shared/components/ui/Input';
import { Textarea } from '@shared/components/ui/Textarea';
import { useAppForm } from '@shared/lib/form';
import { cashierAmountPattern, closeShiftSchema } from '../schemas/cashierShiftSchema';
import { TouchKeypad } from './CheckoutTouchKeys';

export function CloseCashierShiftDialog({
  id,
  canWriteNote,
  onClose,
  onSaved
}: {
  id: number;
  canWriteNote: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const form = useAppForm({
    defaultValues: { amount: '', note: '' },
    validators: { onSubmit: closeShiftSchema },
    onSubmit: ({ value }) => submit(value.amount, value.note)
  });
  const { amount, note } = useStore(form.store, (state) => state.values);
  const valid = cashierAmountPattern.test(amount.trim().replace(',', '.'));

  async function submit(counted: string, closingNote: string) {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      await closeCashierShift(
        id,
        counted.trim().replace(',', '.'),
        canWriteNote ? closingNote : undefined
      );
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t('common.error'));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current) onClose();
      }}
    >
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{t('cashierShift.close')}</DialogTitle>
          <DialogDescription>#{id}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
          className='space-y-4'
        >
          <Field>
            <FieldLabel htmlFor='shift-closing-amount'>{t('cashierShift.counted')}</FieldLabel>
            <Input
              id='shift-closing-amount'
              className='h-11'
              inputMode='decimal'
              required
              value={amount}
              onChange={(event) => form.setFieldValue('amount', event.target.value)}
            />
          </Field>
          <TouchKeypad value={amount.replace(',', '.')} disabled={saving}
            onChange={(value) => form.setFieldValue('amount', value)} />
          {canWriteNote && (
            <Field>
              <FieldLabel htmlFor='shift-closing-note'>{t('cashierShift.note')}</FieldLabel>
              <Textarea
                id='shift-closing-note'
                maxLength={1000}
                value={note}
                onChange={(event) => form.setFieldValue('note', event.target.value)}
              />
            </Field>
          )}
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type='submit' disabled={!valid || saving}>
              {t('cashierShift.close')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
