import { z } from 'zod'

import { emailSchema } from '../../../shared/dtos/email.dto.js'

export const createUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: emailSchema('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['MANAGER', 'USER'], {
    error: 'Role must be MANAGER or USER',
  }),
})

export type CreateUserDto = z.infer<typeof createUserSchema>
