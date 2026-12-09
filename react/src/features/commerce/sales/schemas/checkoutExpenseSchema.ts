import { z } from 'zod';
import type { SaleExpense } from '@services/api/sales/salesTypes';

export const empty = {
  title: '',
  category: '',
  amount: '',
  customerAmount: '',
  customerCharge: false,
  receipt: false,
  paid: false,
  payment: 'cash' as SaleExpense['payment_type'],
  notes: ''
};
export const payments = ['cash', 'bank', 'online'] as const;
export type Draft = typeof empty;

export function parseCheckoutExpenseAmount(value: string) {
  const normalized = value.trim().replace(',', '.');
  const parsed = Number(normalized);
  return /^\d{1,8}(\.\d{1,2})?$/.test(normalized) && parsed > 0 ? parsed : null;
}

export const schema = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: z.string().min(1),
    amount: z.string().refine((value) => parseCheckoutExpenseAmount(value) !== null),
    customerAmount: z.string(),
    customerCharge: z.boolean(),
    receipt: z.boolean(),
    paid: z.boolean(),
    payment: z.enum(payments),
    notes: z.string().max(500)
  })
  .refine((row) => !row.customerCharge || parseCheckoutExpenseAmount(row.customerAmount) !== null);
