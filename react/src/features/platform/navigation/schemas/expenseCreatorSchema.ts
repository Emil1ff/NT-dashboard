import { z } from 'zod';

export const methods = ['cash', 'bank', 'online'] as const;
const lineSchema = z.object({
  key: z.string(),
  name: z.string(),
  quantity: z
    .string()
    .refine((value) => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0),
  amount: z.string().refine((value) => Number.isFinite(Number(value)) && Number(value) > 0),
  note: z.string()
});
export const expenseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.string().min(1),
  date: z.string().min(1),
  payment: z.enum([...methods, '']),
  notes: z.string().max(500),
  items: z.array(lineSchema).min(1)
});
export type Line = z.infer<typeof lineSchema>;
export type ExpenseFormValues = z.infer<typeof expenseSchema>;
