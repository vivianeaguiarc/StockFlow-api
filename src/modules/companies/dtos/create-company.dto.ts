import { z } from 'zod'

import { emailSchema } from '../../../shared/dtos/email.dto.js'

export const createCompanySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required'),
  document: z.string().trim().min(1).optional(),
  email: emailSchema('Invalid company email'),
  phone: z.string().trim().optional(),
  active: z.boolean().optional(),
})

export type CreateCompanyDto = z.infer<typeof createCompanySchema>
