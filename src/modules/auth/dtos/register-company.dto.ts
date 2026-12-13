import { z } from 'zod'

import { emailSchema } from '../../../shared/dtos/email.dto.js'
import { passwordSchema } from '../../../shared/dtos/password.dto.js'

export const registerCompanySchema = z.object({
  company: z.object({
    name: z.string().trim().min(1, 'Company name is required'),
    document: z.string().trim().min(1, 'Company document is required').optional(),
    email: emailSchema('Invalid company email'),
    phone: z.string().trim().optional(),
  }),
  admin: z.object({
    firstName: z.string().trim().min(1, 'First name is required'),
    lastName: z.string().trim().min(1, 'Last name is required'),
    email: emailSchema('Invalid admin email'),
    password: passwordSchema,
  }),
})

export type RegisterCompanyDto = z.infer<typeof registerCompanySchema>

export type RegisterCompanyResponseDto = {
  company: {
    id: string
    name: string
    email: string
  }
  admin: {
    id: string
    firstName: string
    lastName: string
    email: string
    role: 'ADMIN'
  }
}
