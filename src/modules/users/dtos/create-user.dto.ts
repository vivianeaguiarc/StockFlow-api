import { z } from 'zod'

import { emailSchema } from '../../../shared/dtos/email.dto.js'
import { passwordSchema } from '../../../shared/dtos/password.dto.js'

export const createUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: emailSchema('Invalid email'),
  password: passwordSchema,
  role: z.enum(['MANAGER', 'USER'], {
    error: 'Role must be MANAGER or USER',
  }),
})

export type CreateUserDto = z.infer<typeof createUserSchema>
