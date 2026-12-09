'use client';

import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';

interface DetailField {
  label: string;
  value: string | number | null | undefined;
}

export function MarketingCardDetailDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  status,
  error,
  closeLabel
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  fields: DetailField[];
  status?: string;
  error?: string;
  closeLabel: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error ? (
          <p role='alert' className='text-destructive'>
            {error}
          </p>
        ) : null}
        {status && !error ? <p role='status'>{status}</p> : null}
        {fields.length > 0 ? (
          <dl className='grid gap-3 sm:grid-cols-2'>
            {fields
              .filter((field) => field.value !== undefined)
              .map((field) => (
                <div key={field.label} className='rounded-lg border bg-muted/25 p-3'>
                  <dt className='text-muted-foreground text-xs font-medium'>{field.label}</dt>
                  <dd className='mt-1 break-words font-medium'>{field.value ?? '—'}</dd>
                </div>
              ))}
          </dl>
        ) : null}
        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {closeLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
