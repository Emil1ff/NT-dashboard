import * as z from 'zod';

export const cashPaymentMethods = ['cash', 'bank', 'online'] as const;

export const financePaymentSchema = z.object({
  date: z.string(),
  method: z.enum(cashPaymentMethods),
  amount: z
    .string()
    .refine(
      (value) =>
        /^\d+(?:[.,]\d{1,2})?$/.test(value) &&
        Number(value.replace(',', '.')) >= 0.01 &&
        Number(value.replace(',', '.')) <= 99999999.99
    ),
  notes: z.string().max(200),
  account: z.string(),
  transaction: z.string(),
  transactionDate: z.string()
});

export type FinancePaymentValues = z.infer<typeof financePaymentSchema>;
