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
  closeLabel
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  fields: DetailField[];
  closeLabel: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <dl className='grid gap-3 sm:grid-cols-2'>
          {fields.map((field) => (
            <div key={field.label} className='rounded-lg border bg-muted/25 p-3'>
              <dt className='text-muted-foreground text-xs font-medium'>{field.label}</dt>
              <dd className='mt-1 break-words font-medium'>{field.value ?? '—'}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {closeLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
