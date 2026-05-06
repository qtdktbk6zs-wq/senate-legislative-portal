import { z } from 'zod'

export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required.')
    .refine((v) => v.trim().length > 0, 'First name cannot be blank.'),
  lastName: z
    .string()
    .min(1, 'Last name is required.')
    .refine((v) => v.trim().length > 0, 'Last name cannot be blank.'),
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
