import { z } from 'zod';

export const moduleStoreRequestSchema = z.object({ contactNote: z.string().max(255) });
