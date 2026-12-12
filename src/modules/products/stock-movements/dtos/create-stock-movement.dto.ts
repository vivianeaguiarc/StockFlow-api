import { z } from 'zod'

import { MAX_STOCK_QUANTITY } from '../utils/calculate-stock-quantities.js'

export const createStockMovementSchema = z
  .object({
    type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
    quantity: z.coerce.number().int().max(MAX_STOCK_QUANTITY),
    reason: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'IN' || data.type === 'OUT') {
      if (data.quantity <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Quantity must be greater than zero',
          path: ['quantity'],
        })
      }
    }

    if (data.type === 'ADJUSTMENT' && data.quantity < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Quantity cannot be negative',
        path: ['quantity'],
      })
    }

    // Ajuste sobrescreve o estoque sem uma operação real por trás (diferente de
    // IN/OUT), então o motivo é o único registro de por que o número mudou.
    if (data.type === 'ADJUSTMENT' && !data.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Reason is required for ADJUSTMENT movements',
        path: ['reason'],
      })
    }
  })

export type CreateStockMovementDto = z.infer<typeof createStockMovementSchema>
