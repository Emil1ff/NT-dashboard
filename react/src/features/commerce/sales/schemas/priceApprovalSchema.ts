import { z } from 'zod';

export const priceApprovalReasonSchema = z.object({ reason: z.string().trim().min(3).max(1000) });

export function priceDecisionSchema(requiresReason: boolean) {
  return z.object({
    note: z
      .string()
      .trim()
      .min(requiresReason ? 1 : 0)
      .max(1000)
  });
}
