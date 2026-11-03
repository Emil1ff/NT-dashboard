import { z } from 'zod';

export function createUserSchema(isEditing: boolean) {
  return z
    .object({
      first_name: z.string().trim().min(1, 'Ad daxil edin'),
      last_name: z.string(),
      email: z.string().trim().email('Düzgün e-poçt daxil edin'),
      phone: z.string(),
      password: z
        .string()
        .refine(
          (value) => (isEditing && !value) || value.length >= 6,
          'Şifrə ən azı 6 simvol olmalıdır'
        ),
      confirmPassword: z.string(),
      role: z.string().min(1, 'Rol seçin'),
      status: z.enum(['Active', 'Inactive']),
      avatar: z
        .array(z.custom<File>())
        .max(1)
        .refine(
          (files) =>
            files.every(
              (file) => file.size <= 300 * 1024 && ['image/png', 'image/jpeg'].includes(file.type)
            ),
          'Avatar PNG/JPG formatında və ən çox 300 KB olmalıdır'
        ),
      bonusMethod: z.enum(['fixed', 'tiered']),
      bonusPercent: z.number().min(0).max(100),
      bonusTiers: z
        .array(z.object({ from: z.number().min(0), percent: z.number().min(0).max(100) }))
        .min(1)
    })
    .refine((value) => value.password === value.confirmPassword, {
      message: 'Şifrələr uyğun deyil',
      path: ['confirmPassword']
    })
    .refine(
      (value) =>
        value.bonusMethod !== 'tiered' ||
        value.bonusTiers.every((tier, i) => i === 0 || tier.from > value.bonusTiers[i - 1].from),
      { message: 'Mərhələ hədləri artan sıra ilə olmalıdır', path: ['bonusTiers'] }
    );
}
export const userSchema = createUserSchema(false);
export type UserFormValues = z.infer<typeof userSchema>;
