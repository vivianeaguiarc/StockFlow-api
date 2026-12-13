import { z } from 'zod'

import { emailSchema } from '../../../shared/dtos/email.dto.js'
import { passwordSchema } from '../../../shared/dtos/password.dto.js'

export const updateUserSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').optional(),
    lastName: z.string().trim().min(1, 'Last name is required').optional(),
    email: emailSchema('Invalid email').optional(),
    password: passwordSchema.optional(),
    role: z
      .enum(['MANAGER', 'USER'], {
        error: 'Role must be MANAGER or USER',
      })
      .optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  })
  .refine(
    (data) =>
      data.firstName !== undefined ||
      data.lastName !== undefined ||
      data.email !== undefined ||
      data.password !== undefined ||
      data.role !== undefined ||
      data.status !== undefined,
    { message: 'At least one field must be provided' },
  )

export type UpdateUserDto = z.infer<typeof updateUserSchema>
