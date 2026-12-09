import { z } from 'zod';

export const supplierNoteSchema = z.object({ note: z.string().max(5000) });
