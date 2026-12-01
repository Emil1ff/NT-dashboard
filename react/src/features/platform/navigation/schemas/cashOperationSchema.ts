import * as z from 'zod';

export const cashOperationSchema = z.object({
  operationDate: z.string().min(1),
  direction: z.enum(['inflow', 'outflow']),
  paymentType: z.enum(['cash', 'bank', 'online']),
  amount: z.string().refine((value) => Number.isFinite(Number(value)) && Number(value) > 0),
  notes: z.string()
});

export type CashOperationValues = z.infer<typeof cashOperationSchema>;

export const emptyCashOperation: CashOperationValues = {
  operationDate: '', direction: 'inflow', paymentType: 'cash', amount: '', notes: ''
};
