import * as z from 'zod';

export const expenseCreatorSchema = z.object({
  category: z.string().min(1),
  title: z.string().trim().min(1),
  date: z.string().min(1),
  paymentType: z.enum(['cash', 'bank', 'online']),
  itemName: z.string(),
  quantity: z.string().refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0),
  amount: z.string().refine((value) => Number.isFinite(Number(value)) && Number(value) > 0),
  notes: z.string()
});

export type ExpenseCreatorValues = z.infer<typeof expenseCreatorSchema>;

export const emptyExpenseCreator: ExpenseCreatorValues = {
  category: '', title: '', date: '', paymentType: 'cash', itemName: '', quantity: '1', amount: '', notes: ''
};
