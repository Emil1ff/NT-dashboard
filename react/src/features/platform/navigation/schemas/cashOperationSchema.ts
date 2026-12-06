import * as z from 'zod';

export const cashOperationSchema = z.object({
  operationDate: z.string().min(1),
  mode: z.enum(['adjustment', 'transfer']),
  transferOperation: z.enum(['account_to_cash', 'cash_to_account']),
  direction: z.enum(['inflow', 'outflow']),
  paymentType: z.enum(['cash', 'bank', 'online']),
  amount: z
    .string()
    .refine((value) => /^\d+(?:[.,]\d{1,2})?$/.test(value) && Number(value.replace(',', '.')) > 0),
  notes: z.string()
});

export type CashOperationValues = z.infer<typeof cashOperationSchema>;

export const emptyCashOperation: CashOperationValues = {
  operationDate: '',
  direction: 'inflow',
  paymentType: 'cash',
  amount: '',
  notes: '',
  mode: 'adjustment',
  transferOperation: 'account_to_cash'
};
