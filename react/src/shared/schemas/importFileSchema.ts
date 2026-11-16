import * as z from 'zod';

export function createImportFileSchema({
  requiredMessage,
  invalidTypeMessage,
  extensions
}: {
  requiredMessage: string;
  invalidTypeMessage: string;
  extensions: readonly string[];
}) {
  return z.object({
    files: z
      .array(z.custom<File>())
      .min(1, requiredMessage)
      .max(1)
      .refine(
        ([file]) =>
          Boolean(
            file && extensions.some((extension) => file.name.toLowerCase().endsWith(extension))
          ),
        invalidTypeMessage
      )
  });
}

export type ImportFileFormValues = { files: File[] };
