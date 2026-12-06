import { z } from 'zod';

export const purchaseMovementSchema = z.object({
  date: z.iso.date(),
  note: z.string(),
  payment: z.string(),
  refund: z.enum(['cash_refund', 'supplier_credit']),
  lines: z.array(
    z.object({
      lotId: z.string(),
      quantity: z.string(),
      damaged: z.string(),
      cancelled: z.string(),
      price: z.string(),
      batch: z.string(),
      expiry: z.string(),
      alert: z.string()
    })
  )
});

export type PurchaseMovementValues = z.infer<typeof purchaseMovementSchema>;
