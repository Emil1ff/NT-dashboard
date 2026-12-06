import { z } from 'zod';

export const returnQuantityPattern = /^\d{1,12}(\.\d{1,4})?$/;

export const salesReturnFormSchema = z.object({
  quantities: z.record(
    z.string(),
    z.string().refine((value) => !value || returnQuantityPattern.test(value.replace(',', '.')))
  ),
  date: z.iso.date(),
  note: z.string(),
  code: z.string(),
  warehouse: z.string(),
  destination: z.string(),
  card: z.string()
});
