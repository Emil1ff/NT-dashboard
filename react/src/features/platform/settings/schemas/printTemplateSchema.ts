import { z } from 'zod';
import type { PrintDefinition } from '@services/api/settings/printTemplatesApi';

export const printTemplateSchema = z.object({
  definition: z.custom<PrintDefinition>((definition) => {
    const draft = definition as PrintDefinition | undefined;
    return Boolean(
      draft && draft.font.size >= 8 && draft.font.size <= 24 && draft.blocks.length >= 2
    );
  })
});
