import { z } from 'zod';

export const cashierAmountPattern = /^\d{1,16}(\.\d{1,2})?$/;

const cashAmount = z
  .string()
  .refine((value) => cashierAmountPattern.test(value.trim().replace(',', '.')));
const note = z.string().max(1000);

export const closeShiftSchema = z.object({ amount: cashAmount, note });
export const shiftDecisionSchema = z.object({ amount: z.string(), note, funding: z.boolean() });
export const shiftSettingSchema = z.object({
  cashier: z.string().regex(/^\d+$/),
  opening: z.union([z.literal(''), cashAmount]),
  active: z.boolean(),
  mode: z.enum(['store_manager', 'user']),
  recipient: z.string()
});
