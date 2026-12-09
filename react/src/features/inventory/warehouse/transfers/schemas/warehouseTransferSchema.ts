import { z } from 'zod';
import { warehouseTransferKinds } from '@services/api/warehouse/transfers/warehouseTransferTypes';

const decimal = /^\d{1,11}([.,]\d{1,4})?$/;

export const warehouseTransferSchema = z.object({
  type: z.enum(warehouseTransferKinds),
  date: z.iso.date(),
  notes: z.string(),
  source: z.string().min(1),
  destination: z.string().min(1),
  items: z
    .array(
      z
        .object({
          stock: z.object({
            id: z.number().int().positive(),
            productId: z.number().int().positive(),
            productName: z.string(),
            label: z.string(),
            availableQuantity: z.number().positive()
          }),
          quantity: z.string().trim().regex(decimal)
        })
        .refine(({ stock, quantity }) => {
          const amount = Number(quantity.replace(',', '.'));
          return amount > 0 && amount <= stock.availableQuantity;
        })
    )
    .min(1)
});

export type WarehouseTransferDraft = z.input<typeof warehouseTransferSchema>;

export const warehouseTransferReceiptSchema = z.object({
  quantities: z.record(z.string(), z.string().trim().regex(decimal))
});
